import { readFileSync } from 'node:fs';

const SNAPSHOT_URL = new URL('../../../WebGIS_Project/data/national-wells.json', import.meta.url);
const NWDP_SEARCH = 'https://nwdp.nwic.gov.in/api/3/action/datastore_search';
const REPORT_URL = new URL('../../../WebGIS_Project/data/national-well-report.json', import.meta.url);
const LIVE_CACHE_MS = 15 * 60 * 1000;

let baseSnapshot = null;
let reportIndex = null;
const liveStateCache = new Map();

function loadSnapshot() {
  try {
    const parsed = JSON.parse(readFileSync(SNAPSHOT_URL, 'utf8'));
    if (Array.isArray(parsed?.stations)) {
      baseSnapshot = parsed;
      return baseSnapshot;
    }
  } catch (error) {
    console.error('Failed to load national-wells.json:', error.message);
  }
  return baseSnapshot;
}

function loadReportMap() {
  if (reportIndex) return reportIndex;
  reportIndex = new Map();
  try {
    const report = JSON.parse(readFileSync(REPORT_URL, 'utf8'));
    for (const entry of report?.reports || []) {
      const m = /CGWB\s+(.+?)\s*\(2026/i.exec(entry.resource || '');
      if (m && entry.resourceId) {
        reportIndex.set(m[1].trim().toLowerCase(), entry.resourceId);
      }
    }
  } catch {
    // Non-fatal: live per-state refresh simply won't be enabled.
  }
  return reportIndex;
}

function formatIstDay(offsetDays) {
  const istMs = Date.now() + 5.5 * 3600 * 1000 - offsetDays * 86400 * 1000;
  const d = new Date(istMs);
  return `${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${d.getUTCFullYear()}`;
}

function cleanText(value) {
  const s = String(value ?? '').trim();
  return !s || s === '-' || s.toUpperCase() === 'NA' ? null : s;
}

async function tryLiveStateRefresh(stateKey, seedStations) {
  const cached = liveStateCache.get(stateKey);
  if (cached && Date.now() - cached.fetchedAt < LIVE_CACHE_MS) {
    return cached;
  }
  const resourceId = loadReportMap().get(stateKey);
  if (!resourceId) return null;

  const day = formatIstDay(1); // Yesterday IST is typically complete on NWDP
  const today = formatIstDay(0);
  const byId = new Map(seedStations.map(s => [s.id, s]));
  let updated = 0;

  for (const dStr of [today, day]) {
    try {
      const url = new URL(NWDP_SEARCH);
      url.search = new URLSearchParams({ resource_id: resourceId, q: dStr, limit: '2000' });
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const data = await res.json();
      if (!data.success || !Array.isArray(data.result?.records)) continue;
      for (const row of data.result.records) {
        const rawTime = String(row['Data Acquisition Time'] ?? '').trim();
        if (!rawTime.startsWith(dStr)) continue;
        const field = Object.keys(row).find(k => /ground\s*water.*level.*telemetry/i.test(k));
        if (!field || !row.Station || !row.State) continue;
        const match = /^(\d\d)-(\d\d)-(\d{4})[ T](\d\d:\d\d)(?::\d\d)?$/.exec(rawTime);
        if (!match) continue;
        const lat = Number(row.Latitude);
        const lon = Number(row.Longitude);
        const lvl = Number(row[field]);
        if (![row.Latitude, row.Longitude, row[field]].every(v => String(v ?? '').trim() && Number.isFinite(Number(v)))) continue;
        if (lat < 6 || lat > 38 || lon < 68 || lon > 98) continue;
        const [, dd, mm, yyyy, hhmm] = match;
        const observed = new Date(`${yyyy}-${mm}-${dd}T${hhmm}:00+05:30`);
        if (!Number.isFinite(+observed) || +observed > Date.now() + 300000) continue;
        const agency = String(row.Agency ?? '').trim();
        const state = String(row.State ?? '').trim();
        const district = String(row.District ?? '').trim();
        const name = String(row.Station ?? '').trim();
        const id = Buffer.from(JSON.stringify([agency, state, district, name, lat, lon])).toString('base64url');
        const prev = byId.get(id);
        if (!prev || observed.toISOString() >= prev.latest.observedAt) {
          const block = cleanText(row.Block);
          byId.set(id, {
            id,
            name,
            state,
            district,
            agency,
            ...(block ? { block } : {}),
            latitude: lat,
            longitude: lon,
            quality: Math.abs(lvl) > 200 ? 'outlier_extreme' : 'ok',
            latest: { observedAt: observed.toISOString(), levelMeters: lvl },
          });
          updated++;
        }
      }
    } catch {
      // Keep snapshot data on any live timeout/failure
    }
  }

  const entry = {
    fetchedAt: Date.now(),
    importedAt: new Date().toISOString(),
    updated,
    stations: [...byId.values()],
  };
  liveStateCache.set(stateKey, entry);
  return entry;
}

function sendJson(res, status, payload, cacheControl) {
  if (typeof res.setHeader === 'function' && typeof res.status === 'function') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', cacheControl);
    return res.status(status).json(payload);
  }
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': cacheControl,
  });
  res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    if (typeof res.setHeader === 'function' && typeof res.status === 'function') {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      return res.status(204).end();
    }
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
    });
    return res.end();
  }

  if (req.method !== 'GET') {
    if (typeof res.setHeader === 'function' && typeof res.status === 'function') {
      res.setHeader('Allow', 'GET');
      return res.status(405).end();
    }
    return res.writeHead(405, { Allow: 'GET' }).end();
  }

  const data = baseSnapshot ?? loadSnapshot();
  if (!data || !Array.isArray(data.stations)) {
    return sendJson(res, 503, { error: 'Groundwater snapshot unavailable' }, 'no-store');
  }

  const url = new URL(req.url, 'https://localhost');
  const state = url.searchParams.get('state')?.trim().toLowerCase() || '';
  const district = url.searchParams.get('district')?.trim().toLowerCase() || '';
  const block = url.searchParams.get('block')?.trim().toLowerCase() || '';
  const wantStatus = url.searchParams.get('status')?.trim().toLowerCase() || '';
  const wantLive = url.searchParams.get('live') === '1' && Boolean(state);

  let stations = data.stations.filter(s =>
    (!state || s.state?.toLowerCase() === state) &&
    (!district || s.district?.toLowerCase() === district) &&
    (!block || s.block?.toLowerCase() === block)
  );
  let importedAt = data.importedAt;
  let source = data.source || 'National Water Data Portal';
  let liveMerged = false;

  if (wantLive && stations.length) {
    const refreshed = await tryLiveStateRefresh(state, stations);
    if (refreshed && refreshed.updated > 0) {
      stations = refreshed.stations.filter(s =>
        (!district || s.district?.toLowerCase() === district) &&
        (!block || s.block?.toLowerCase() === block)
      );
      importedAt = refreshed.importedAt;
      source = `${source} + live NWDP overlay`;
      liveMerged = true;
    }
  }

  const now = Date.now();
  let recent = 0;
  let delayed = 0;
  let staleCount = 0;
  let outliers = 0;

  let results = stations.map(s => {
    const parsedTime = Date.parse(s.latest?.observedAt);
    const age = Number.isFinite(parsedTime) ? (now - parsedTime) / 3600000 : NaN;
    const status = !Number.isFinite(age) || age < 0 ? 'Unknown' : age <= 12 ? 'Recent' : age <= 48 ? 'Delayed' : 'Stale';
    if (status === 'Recent') recent++;
    else if (status === 'Delayed') delayed++;
    else if (status === 'Stale') staleCount++;
    const quality = s.quality || (Math.abs(s.latest?.levelMeters ?? 0) > 200 ? 'outlier_extreme' : 'ok');
    if (quality !== 'ok') outliers++;
    return {
      ...s,
      quality,
      ageHours: Number.isFinite(age) ? Math.round(age * 10) / 10 : null,
      status,
    };
  });

  if (wantStatus) {
    results = results.filter(s => s.status.toLowerCase() === wantStatus);
  }

  const snapshotAgeHours = Number.isFinite(Date.parse(importedAt))
    ? (now - Date.parse(importedAt)) / 3600000
    : Infinity;
  const stale = snapshotAgeHours > 24 && !liveMerged;

  return sendJson(
    res,
    200,
    {
      source,
      importedAt,
      complete: Boolean(data.complete),
      stale,
      liveMerged,
      count: results.length,
      summary: { recent, delayed, stale: staleCount, outliers },
      stations: results,
    },
    stale ? 'public, max-age=60, s-maxage=300' : 'public, max-age=60, s-maxage=600'
  );
}
