import { readFileSync } from 'node:fs';

const resource = '6a4a0630-f612-4d57-b340-51c151ab7562';
const field = 'Groundwater Level Telemetry 6 Hourly (meter)';
let cached = JSON.parse(readFileSync(new URL('./fallback.json', import.meta.url), 'utf8'));
let offline = true;
let pending;
let retryAfter = 0;

function normalize(row) {
  const time = row['Data Acquisition Time'];
  const match = /^(\d\d)-(\d\d)-(\d{4}) (\d\d:\d\d)$/.exec(time);
  if (!match || !row.Station || !row.District || row.State !== 'Goa' || row.Agency !== 'CGWB') return;
  const [, day, month, year, clock] = match;
  const local = year + '-' + month + '-' + day + 'T' + clock;
  const check = new Date(local + ':00Z');
  if (!Number.isFinite(+check) || check.toISOString().slice(0, 16) !== local) return;
  if (![row.Latitude, row.Longitude, row[field]].every(value =>
    String(value ?? '').trim() && Number.isFinite(Number(value)))) return;
  const latitude = Number(row.Latitude);
  const longitude = Number(row.Longitude);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return;
  const identity = ['CGWB', 'Goa', row.District, row.Station, latitude, longitude];
  return {
    id: Buffer.from(JSON.stringify(identity)).toString('base64url'),
    name: row.Station, district: row.District, latitude, longitude,
    latest: { observedAt: new Date(local + ':00+05:30').toISOString(), levelMeters: Number(row[field]) },
  };
}

async function downloadLatest() {
  const url = new URL('https://nwdp.nwic.gov.in/api/3/action/datastore_search');
  url.search = new URLSearchParams({ resource_id: resource, limit: '2000', sort: '_id desc' });
  const response = await fetch(url, { signal: AbortSignal.timeout(18000) });
  if (!response.ok) throw new Error('NWDP HTTP ' + response.status);
  const data = await response.json();
  if (!data.success || data.result?.resource_id !== resource || !Array.isArray(data.result.records)) {
    throw new Error('Unexpected NWDP response');
  }
  const stations = new Map();
  for (const row of data.result.records) {
    const station = normalize(row);
    if (!station) continue;
    const previous = stations.get(station.id);
    if (!previous || station.latest.observedAt > previous.latest.observedAt) stations.set(station.id, station);
  }
  if (!stations.size) throw new Error('No usable readings');
  return {
    importedAt: new Date().toISOString(), source: 'CGWB via NWDP',
    stations: [...stations.values()].sort((a, b) => b.latest.observedAt.localeCompare(a.latest.observedAt)),
  };
}

export async function latest(request, response) {
  if (request.method !== 'GET') return response.writeHead(405, { Allow: 'GET' }).end();
  if (Date.now() >= retryAfter) {
    pending ??= downloadLatest().then(data => {
      cached = data;
      offline = false;
      retryAfter = Date.now() + 900000;
    }).catch(error => {
      console.warn('NWDP unavailable', error.message);
      offline = true;
      retryAfter = Date.now() + 60000;
    }).finally(() => { pending = undefined; });
    await pending;
  }
  const stale = offline || Date.now() - Date.parse(cached.importedAt) >= 900000;
  response.writeHead(cached ? 200 : 503, {
    'Content-Type': 'application/json',
    'Cache-Control': stale ? 'no-store' : 'public, max-age=60, s-maxage=600',
  });
  response.end(JSON.stringify(cached ? { ...cached, stale } : { error: 'NWDP unavailable' }));
}
