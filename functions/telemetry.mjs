import { readFileSync } from 'node:fs';

const RESOURCE = '6a4a0630-f612-4d57-b340-51c151ab7562';
const FIELD = 'Groundwater Level Telemetry 6 Hourly (meter)';
const NWDP_SEARCH = 'https://nwdp.nwic.gov.in/api/3/action/datastore_search';
const CACHE_TTL_MS = 15 * 60 * 1000;
const ERROR_RETRY_MS = 60 * 1000;
const LOOKBACK_DAYS = 5;

let cached = loadFallback();
let offline = true;
let pending;
let retryAfter = 0;

function loadFallback() {
  try {
    return JSON.parse(readFileSync(new URL('./fallback.json', import.meta.url), 'utf8'));
  } catch {
    return { importedAt: null, source: 'CGWB via NWDP', stations: [] };
  }
}

function formatIstDay(offsetDays) {
  const istMs = Date.now() + 5.5 * 3600 * 1000 - offsetDays * 86400 * 1000;
  const d = new Date(istMs);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getUTCFullYear());
  return `${dd}-${mm}-${yyyy}`;
}

function cleanText(value) {
  const s = String(value ?? '').trim();
  return !s || s === '-' || s.toUpperCase() === 'NA' ? null : s;
}

function normalize(row) {
  const time = String(row['Data Acquisition Time'] ?? '').trim();
  const match = /^(\d\d)-(\d\d)-(\d{4})[ T](\d\d:\d\d)(?::\d\d)?$/.exec(time);
  if (!match || !row.Station || !row.District || row.State !== 'Goa' || row.Agency !== 'CGWB') return null;
  const [, day, month, year, clock] = match;
  const local = `${year}-${month}-${day}T${clock}`;
  const check = new Date(`${local}:00Z`);
  if (!Number.isFinite(+check) || check.toISOString().slice(0, 16) !== local) return null;
  if (![row.Latitude, row.Longitude, row[FIELD]].every(value =>
    String(value ?? '').trim() && Number.isFinite(Number(value)))) return null;
  const latitude = Number(row.Latitude);
  const longitude = Number(row.Longitude);
  const levelMeters = Number(row[FIELD]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  const observed = new Date(`${local}:00+05:30`);
  if (+observed > Date.now() + 5 * 60 * 1000) return null;
  const identity = ['CGWB', 'Goa', row.District, row.Station, latitude, longitude];
  const block = cleanText(row.Block);
  const rlMsl = String(row.RL_MSL ?? '').trim();
  return {
    id: Buffer.from(JSON.stringify(identity)).toString('base64url'),
    name: String(row.Station).trim(),
    state: 'Goa',
    district: String(row.District).trim(),
    agency: 'CGWB',
    ...(block ? { block } : {}),
    ...(rlMsl && Number.isFinite(Number(rlMsl)) ? { rlMsl: Number(rlMsl) } : {}),
    latitude,
    longitude,
    quality: Math.abs(levelMeters) > 200 ? 'outlier_extreme' : 'ok',
    latest: {
      observedAt: observed.toISOString(),
      levelMeters,
    },
  };
}

async function fetchDay(dayStr) {
  const records = [];
  let offset = 0;
  const limit = 1000;
  while (offset < 10000) {
    const url = new URL(NWDP_SEARCH);
    url.search = new URLSearchParams({
      resource_id: RESOURCE,
      q: dayStr,
      limit: String(limit),
      offset: String(offset),
    });
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`NWDP HTTP ${response.status}`);
    const data = await response.json();
    if (!data.success || data.result?.resource_id !== RESOURCE || !Array.isArray(data.result.records)) {
      throw new Error('Unexpected NWDP response');
    }
    const batch = data.result.records;
    for (const row of batch) {
      if (String(row['Data Acquisition Time'] ?? '').trim().startsWith(dayStr)) {
        records.push(row);
      }
    }
    offset += batch.length;
    const total = Number(data.result.total);
    if (!batch.length || (Number.isFinite(total) && offset >= total)) break;
  }
  return records;
}

async function downloadLatest() {
  const days = Array.from({ length: LOOKBACK_DAYS }, (_, i) => formatIstDay(i));
  const settled = await Promise.allSettled(days.map(fetchDay));
  const stations = new Map();

  // Seed with fallback so stations offline for >5 days remain represented with original timestamps.
  for (const prev of cached?.stations || []) {
    if (prev?.id && prev?.latest?.observedAt) stations.set(prev.id, prev);
  }

  let freshRows = 0;
  let dayErrors = 0;
  for (const result of settled) {
    if (result.status !== 'fulfilled') {
      dayErrors++;
      continue;
    }
    for (const row of result.value) {
      const station = normalize(row);
      if (!station) continue;
      freshRows++;
      const previous = stations.get(station.id);
      if (!previous || station.latest.observedAt >= previous.latest.observedAt) {
        stations.set(station.id, station);
      }
    }
  }

  if (freshRows === 0) {
    throw new Error(dayErrors === days.length ? 'All NWDP day queries failed' : 'No usable Goa readings in last 5 days');
  }

  const list = [...stations.values()].sort((a, b) =>
    b.latest.observedAt.localeCompare(a.latest.observedAt)
  );
  return {
    importedAt: new Date().toISOString(),
    source: 'CGWB via NWDP (live)',
    lookbackDays: LOOKBACK_DAYS,
    partial: dayErrors > 0,
    stations: list,
  };
}

export async function latest(request, response) {
  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
    });
    return response.end();
  }
  if (request.method !== 'GET') {
    return response.writeHead(405, { Allow: 'GET' }).end();
  }
  if (Date.now() >= retryAfter) {
    pending ??= downloadLatest().then(data => {
      cached = data;
      offline = false;
      retryAfter = Date.now() + CACHE_TTL_MS;
    }).catch(error => {
      console.warn('NWDP Goa refresh unavailable:', error.message);
      offline = true;
      retryAfter = Date.now() + ERROR_RETRY_MS;
    }).finally(() => {
      pending = undefined;
    });
    await pending;
  }

  const stale = offline || !cached?.importedAt || Date.now() - Date.parse(cached.importedAt) >= CACHE_TTL_MS;
  const hasStations = Boolean(cached?.stations?.length);
  const now = Date.now();
  const payload = hasStations ? {
    ...cached,
    count: cached.stations.length,
    stale,
    stations: cached.stations.map(s => {
      const age = (now - Date.parse(s.latest.observedAt)) / 3600000;
      return {
        ...s,
        ageHours: Number.isFinite(age) ? Math.round(age * 10) / 10 : null,
        status: !Number.isFinite(age) || age < 0 ? 'Unknown' : age <= 12 ? 'Recent' : age <= 48 ? 'Delayed' : 'Stale',
      };
    }),
  } : { error: 'NWDP unavailable and no fallback snapshot found' };

  response.writeHead(hasStations ? 200 : 503, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': stale ? 'no-store' : 'public, max-age=60, s-maxage=600',
  });
  response.end(JSON.stringify(payload));
}
