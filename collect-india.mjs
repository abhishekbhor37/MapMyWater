import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, 'WebGIS_Project', 'data');
const OUT_WELLS = path.join(DATA_DIR, 'national-wells.json');
const OUT_REPORT = path.join(DATA_DIR, 'national-well-report.json');
const OUT_GOA = path.join(DATA_DIR, 'dwlr-latest.json');
const OUT_FALLBACK = path.join(ROOT, 'functions', 'fallback.json');

const BASE = 'https://nwdp.nwic.gov.in/api/3/action/';
const DATASET = 'ground-water-level-telemetry-daily-cgwb-as-assam';

// Parse CLI flags: --mode=fast|full (default fast), --days=5, --concurrency=3
const args = Object.fromEntries(
  process.argv.slice(2)
    .filter(a => a.startsWith('--'))
    .map(a => {
      const [k, v = 'true'] = a.slice(2).split('=');
      return [k, v];
    })
);
const MODE = args.mode === 'full' ? 'full' : 'fast';
const LOOKBACK_DAYS = Math.max(1, Math.min(30, Number(args.days) || 5));
const CONCURRENCY = Math.max(1, Math.min(5, Number(args.concurrency) || 3));
const OUTLIER_ABS_METERS = 200;

function formatIstDay(offsetDays) {
  const istMs = Date.now() + 5.5 * 3600 * 1000 - offsetDays * 86400 * 1000;
  const d = new Date(istMs);
  return `${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${d.getUTCFullYear()}`;
}

function cleanText(value) {
  const s = String(value ?? '').trim();
  return !s || s === '-' || s.toUpperCase() === 'NA' ? null : s;
}

async function request(action, params, timeoutMs = 35000) {
  const url = new URL(BASE + action);
  url.search = new URLSearchParams(params);
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data.success) throw new Error(JSON.stringify(data.error));
      return data.result;
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(r => setTimeout(r, attempt * 2000));
    }
  }
}

function normalize(row) {
  const field = Object.keys(row).find(key =>
    /ground\s*water.*level.*telemetry/i.test(key)
  );
  if (!field) return null;

  const state = String(row.State ?? '').trim();
  const district = String(row.District ?? '').trim();
  const name = String(row.Station ?? '').trim();
  const agency = String(row.Agency ?? '').trim();
  if (!state || !name) return null;

  if (![row.Latitude, row.Longitude, row[field]].every(v =>
    String(v ?? '').trim() && Number.isFinite(Number(v)))) return null;

  const latitude = Number(row.Latitude);
  const longitude = Number(row.Longitude);
  const level = Number(row[field]);
  if (latitude < 6 || latitude > 38 || longitude < 68 || longitude > 98) return null;

  const raw = String(row['Data Acquisition Time'] ?? '').trim();
  const match = raw.match(/^(\d{2})-(\d{2})-(\d{4})[ T](\d{2}:\d{2})(?::\d{2})?$/);
  if (!match) return null;

  const [, d, m, y, t] = match;
  const local = `${y}-${m}-${d}T${t}`;
  const check = new Date(`${local}:00Z`);
  if (!Number.isFinite(+check) || check.toISOString().slice(0, 16) !== local) return null;

  const observed = new Date(`${local}:00+05:30`);
  if (+observed > Date.now() + 300000) return null;

  const identity = [agency, state, district, name, latitude, longitude];
  const block = cleanText(row.Block);
  const tehsil = cleanText(row.Tehsil);
  const basin = cleanText(row.Basin);
  const rlMsl = String(row.RL_MSL ?? '').trim();
  const quality = Math.abs(level) > OUTLIER_ABS_METERS ? 'outlier_extreme' : 'ok';

  return {
    id: Buffer.from(JSON.stringify(identity)).toString('base64url'),
    name,
    state,
    district,
    agency,
    ...(block ? { block } : {}),
    ...(tehsil ? { tehsil } : {}),
    ...(basin ? { basin } : {}),
    ...(rlMsl && Number.isFinite(Number(rlMsl)) ? { rlMsl: Number(rlMsl) } : {}),
    latitude,
    longitude,
    quality,
    latest: {
      observedAt: observed.toISOString(),
      levelMeters: level,
    },
  };
}

async function atomicWrite(target, content) {
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, content, 'utf8');
  await fs.rename(tmp, target);
}

async function loadExisting() {
  try {
    const parsed = JSON.parse(await fs.readFile(OUT_WELLS, 'utf8'));
    if (Array.isArray(parsed?.stations)) return parsed;
  } catch {
    // No existing snapshot
  }
  return { stations: [] };
}

function upsert(map, station) {
  const prev = map.get(station.id);
  if (!prev || station.latest.observedAt >= prev.latest.observedAt) {
    map.set(station.id, station);
    return !prev || station.latest.observedAt > prev.latest.observedAt;
  }
  return false;
}

async function fetchResourceFast(resource, days, wells) {
  let valid = 0;
  let updated = 0;
  let rowsFetched = 0;
  const ids = new Set();
  const dayErrors = [];

  for (const dayStr of days) {
    let offset = 0;
    const limit = 2000;
    try {
      while (offset < 20000) {
        const result = await request('datastore_search', {
          resource_id: resource.id,
          q: dayStr,
          limit: String(limit),
          offset: String(offset),
        }, 25000);
        if (!Array.isArray(result.records)) throw new Error('Unexpected response');
        const rows = result.records;
        rowsFetched += rows.length;
        for (const row of rows) {
          if (!String(row['Data Acquisition Time'] ?? '').trim().startsWith(dayStr)) continue;
          const station = normalize(row);
          if (!station) continue;
          valid++;
          ids.add(station.id);
          if (upsert(wells, station)) updated++;
        }
        offset += rows.length;
        const total = Number(result.total);
        if (!rows.length || (Number.isFinite(total) && offset >= total)) break;
      }
    } catch (error) {
      dayErrors.push(`${dayStr}: ${error.message}`);
    }
  }

  return {
    resource: resource.name,
    resourceId: resource.id,
    mode: 'fast',
    records: rowsFetched,
    usableRecords: valid,
    wells: ids.size,
    updated,
    status: dayErrors.length === days.length
      ? 'Error'
      : ids.size
        ? (dayErrors.length ? 'Partial' : 'Complete')
        : 'No recent readings',
    ...(dayErrors.length ? { errors: dayErrors } : {}),
  };
}

async function fetchResourceFull(resource, wells) {
  let offset = 0;
  let total = null;
  let valid = 0;
  let updated = 0;
  const ids = new Set();
  let lastPage = null;

  try {
    while (true) {
      const result = await request('datastore_search', {
        resource_id: resource.id,
        limit: '5000',
        offset: String(offset),
        sort: '_id asc',
      }, 45000);
      if (!Array.isArray(result.records)) throw new Error('Unexpected response');
      const rows = result.records;
      if (result.total != null && Number.isFinite(Number(result.total))) {
        total = Number(result.total);
      }
      if (!rows.length) {
        if (total !== null && offset < total) throw new Error('Incomplete pagination');
        break;
      }
      const page = rows[0]._id;
      if (page != null && page === lastPage) throw new Error('Repeated page detected');
      lastPage = page;

      for (const row of rows) {
        const station = normalize(row);
        if (!station) continue;
        valid++;
        ids.add(station.id);
        if (upsert(wells, station)) updated++;
      }
      offset += rows.length;
      if (total !== null && offset >= total) break;
      await new Promise(r => setTimeout(r, 200));
    }

    return {
      resource: resource.name,
      resourceId: resource.id,
      mode: 'full',
      records: offset,
      usableRecords: valid,
      wells: ids.size,
      updated,
      status: ids.size ? 'Complete' : 'No usable readings',
    };
  } catch (error) {
    return {
      resource: resource.name,
      resourceId: resource.id,
      mode: 'full',
      records: offset,
      usableRecords: valid,
      wells: ids.size,
      updated,
      status: 'Incomplete',
      error: error.message,
    };
  }
}

async function runPool(items, worker, size) {
  const results = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (true) {
      const idx = next++;
      if (idx >= items.length) break;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

const existing = await loadExisting();
const wells = new Map();
if (MODE === 'fast') {
  for (const s of existing.stations) {
    if (s?.id && s?.latest?.observedAt && Number.isFinite(s.latest?.levelMeters)) {
      const quality = Math.abs(s.latest.levelMeters) > OUTLIER_ABS_METERS ? 'outlier_extreme' : 'ok';
      wells.set(s.id, { ...s, quality });
    }
  }
}

console.log(`Mode: ${MODE} | Seeded wells: ${wells.size} | Lookback days: ${MODE === 'fast' ? LOOKBACK_DAYS : 'ALL'}`);
const catalog = await request('package_show', { id: DATASET });
const resources = catalog.resources.filter(r =>
  /2026\s*[-–—]\s*2030/.test(r.name || '') && /telemetry/i.test(r.name || '')
);
if (!resources.length) throw new Error('No matching 2026-2030 telemetry resources found.');

const days = Array.from({ length: LOOKBACK_DAYS }, (_, i) => formatIstDay(i));
if (MODE === 'fast') console.log('Querying IST dates:', days.join(', '));

const reports = await runPool(
  resources,
  async (resource, idx) => {
    const label = `[${idx + 1}/${resources.length}] ${resource.name}`;
    const report = MODE === 'fast'
      ? await fetchResourceFast(resource, days, wells)
      : await fetchResourceFull(resource, wells);
    console.log(`${label} → ${report.status} (wells:${report.wells}, updated:${report.updated})`);
    return report;
  },
  CONCURRENCY
);

const stations = [...wells.values()].sort((a, b) =>
  a.state.localeCompare(b.state) || a.district.localeCompare(b.district) || a.name.localeCompare(b.name)
);

// Integrity safeguard: never replace a healthy snapshot with an empty/shrunk dataset.
const minExpected = existing.stations.length >= 200
  ? Math.floor(existing.stations.length * 0.5)
  : 100;
if (stations.length < minExpected) {
  throw new Error(`Integrity guard triggered: got ${stations.length} stations (< ${minExpected} minimum). Existing files left untouched.`);
}

const now = Date.now();
const ageHours = s => (now - Date.parse(s.latest.observedAt)) / 3600000;
const summary = {
  generatedAt: new Date().toISOString(),
  mode: MODE,
  ...(MODE === 'fast' ? { lookbackDays: LOOKBACK_DAYS, queriedDatesIst: days } : {}),
  resourcesFound: resources.length,
  resourcesComplete: reports.filter(r => r.status === 'Complete').length,
  uniqueWells: stations.length,
  updatedWells: reports.reduce((sum, r) => sum + (r.updated || 0), 0),
  states: new Set(stations.map(s => s.state)).size,
  districts: new Set(stations.map(s => `${s.state}|${s.district}`)).size,
  blocksPopulated: stations.filter(s => Boolean(s.block)).length,
  outliersFlagged: stations.filter(s => s.quality !== 'ok').length,
  within12Hours: stations.filter(s => ageHours(s) <= 12).length,
  between12And48Hours: stations.filter(s => ageHours(s) > 12 && ageHours(s) <= 48).length,
  olderThan48Hours: stations.filter(s => ageHours(s) > 48).length,
};

await atomicWrite(OUT_REPORT, JSON.stringify({ summary, reports }, null, 2));
await atomicWrite(
  OUT_WELLS,
  JSON.stringify({
    importedAt: summary.generatedAt,
    source: 'National Water Data Portal (CGWB Telemetry)',
    complete: reports.every(r => r.status === 'Complete'),
    summary,
    stations,
  })
);

// Keep Goa fallback snapshots in sync with all available Goa stations (no longer 1-station Yedda_2 only).
const goaStations = stations
  .filter(s => s.state === 'Goa')
  .sort((a, b) => b.latest.observedAt.localeCompare(a.latest.observedAt));
if (goaStations.length >= 10) {
  const goaPayload = JSON.stringify({
    importedAt: summary.generatedAt,
    source: 'CGWB via National Water Data Portal',
    stations: goaStations,
  });
  await atomicWrite(OUT_GOA, goaPayload);
  await atomicWrite(OUT_FALLBACK, goaPayload);
}

console.log('\nCollection summary:', JSON.stringify(summary, null, 2));
console.log(`Saved ${stations.length} stations (${goaStations.length} Goa) atomically.`);
