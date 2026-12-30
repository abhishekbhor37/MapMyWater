import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import indiaHandler from '../api/v1/india/latest.mjs';
import assistantHandler from '../api/v1/assistant.mjs';
import { latest as goaHandler } from '../functions/telemetry.mjs';

let passed = 0;
async function test(name, fn) {
  await fn();
  console.log(`PASS  ${name}`);
  passed++;
}

// 1. Syntax check across all active scripts
for (const file of [
  'preview.mjs',
  'collect-india.mjs',
  'api/v1/goa/latest.mjs',
  'api/v1/india/latest.mjs',
  'api/v1/assistant.mjs',
  'functions/telemetry.mjs',
  'WebGIS_Project/districts.js',
  'WebGIS_Project/dwlr-readings.js',
  'WebGIS_Project/insights.js',
  'WebGIS_Project/features-3d.js',
  'WebGIS_Project/drought.js',
  'WebGIS_Project/profile.js',
  'WebGIS_Project/assistant.js',
]) {
  await test(`syntax: ${file}`, () => {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  });
}

// 2. Dataset integrity
await test('data: national-wells.json schema & integrity', () => {
  const data = JSON.parse(fs.readFileSync('WebGIS_Project/data/national-wells.json', 'utf8'));
  assert.ok(Array.isArray(data.stations) && data.stations.length >= 1000, 'Expected >= 1000 stations');
  const ids = new Set();
  let bad = 0;
  for (const s of data.stations) {
    assert.ok(s.id && s.name && s.state, 'Station missing required fields');
    assert.ok(!ids.has(s.id), `Duplicate station id: ${s.id}`);
    ids.add(s.id);
    if (
      !Number.isFinite(s.latitude) || s.latitude < 6 || s.latitude > 38 ||
      !Number.isFinite(s.longitude) || s.longitude < 68 || s.longitude > 98 ||
      !Number.isFinite(s.latest?.levelMeters) ||
      !Number.isFinite(Date.parse(s.latest?.observedAt))
    ) {
      bad++;
    }
  }
  assert.equal(bad, 0, `Found ${bad} invalid station records`);
});

await test('data: Goa fallback snapshots have >= 30 stations', () => {
  const fb = JSON.parse(fs.readFileSync('functions/fallback.json', 'utf8'));
  const dl = JSON.parse(fs.readFileSync('WebGIS_Project/data/dwlr-latest.json', 'utf8'));
  assert.ok(fb.stations.length >= 30, `fallback.json has only ${fb.stations.length} stations`);
  assert.ok(dl.stations.length >= 30, `dwlr-latest.json has only ${dl.stations.length} stations`);
});

await test('data: web GeoJSONs & districts.json readable', () => {
  for (const fn of ['national_web.geojson', 'state_web.geojson', 'district_web.geojson']) {
    const g = JSON.parse(fs.readFileSync(`WebGIS_Project/data/${fn}`, 'utf8'));
    assert.equal(g.type, 'FeatureCollection');
    assert.ok(g.features.length >= 1);
  }
  const d = JSON.parse(fs.readFileSync('WebGIS_Project/data/districts.json', 'utf8'));
  assert.ok(d.length >= 700);
});

// 3. Security hygiene checks
await test('security: index.html has no dead Stamen/watermarked CARTO URL or unescaped setHTML popup', () => {
  const html = fs.readFileSync('WebGIS_Project/index.html', 'utf8');
  assert.ok(!html.includes('stamen-tiles.a.ssl.fastly.net'), 'Dead Stamen URL still present');
  assert.ok(!html.includes('basemaps.cartocdn.com'), 'Watermarked CARTO URL still present');
  assert.ok(!html.includes('.setHTML('), 'Unescaped setHTML popup still present');
  assert.ok(html.includes('.setDOMContent('), 'Expected safe setDOMContent popup');
});

await test('webgis: MapLibre v4 Promise cluster click, top-level zoom expr & deep-zoom exact source', () => {
  const dwlr = fs.readFileSync('WebGIS_Project/dwlr-readings.js', 'utf8');
  const html = fs.readFileSync('WebGIS_Project/index.html', 'utf8');
  assert.ok(dwlr.includes('await src.getClusterExpansionZoom(clusterId)'), 'Expected Promise-based getClusterExpansionZoom');
  assert.ok(dwlr.includes('mw-wells-exact'), 'Expected unclustered exact source for deep zoom');
  assert.ok(dwlr.includes('minzoom:9'), 'Expected exact dots visible from zoom 9 to max zoom');
  assert.ok(!/"circle-stroke-width":\s*\[\s*"case"/.test(dwlr), 'MapLibre forbids zoom nested inside case');
  assert.ok(html.includes('glyphs:'), 'Expected MapLibre style glyphs property for cluster counts');
});

await test('security: no hardcoded secrets in active source files', () => {
  const re = /(AIza[0-9A-Za-z_-]{35}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{36}|AKIA[0-9A-Z]{16}|PRIVATE KEY)/;
  for (const f of ['preview.mjs', 'collect-india.mjs', 'api/v1/india/latest.mjs', 'api/v1/assistant.mjs', 'functions/telemetry.mjs', 'WebGIS_Project/index.html', 'WebGIS_Project/dwlr-readings.js', 'WebGIS_Project/insights.js', 'WebGIS_Project/features-3d.js', 'WebGIS_Project/drought.js', 'WebGIS_Project/profile.js', 'WebGIS_Project/assistant.js']) {
    const content = fs.readFileSync(f, 'utf8');
    assert.ok(!re.test(content), `Potential secret pattern in ${f}`);
  }
});

// 4. DSS & Analytics engine unit tests
await test('engine: stats(), annual() GEC-2015, daily() IST', () => {
  const src = fs.readFileSync('WebGIS_Project/insights.js', 'utf8').replace(/\r\n/g, '\n');
  const match = src.match(/function engine\(\)\{[\s\S]*?\nreturn \{stats,annual,daily\}\n\}/);
  assert.ok(match, 'engine() block not found');
  const engine = new Function(match[0] + '; return engine();')();
  const data = JSON.parse(fs.readFileSync('WebGIS_Project/data/national-wells.json', 'utf8'));
  const st = engine.stats(data.stations, Date.now());
  assert.equal(st.n, data.stations.length);
  assert.ok(Number.isFinite(st.median));

  const base = {
    area: 1, sy: 5, rain: 1000, threshold: 100, factor: 12, loss: 10, share: 25, wtf: 0,
    canalArea: 0, seep: 0, days: 0, pond: 0, wet: 0, rate: 1.4, storage: 0, struct: 40,
    surface: 0, srf: 0, gwr: 10, stream: 0, pump: 150, ha: 2, need: 400, eff: 60,
    people: 250, lpcd: 70, ind: 10, animals: 0, animalRate: 0, reserve: 0,
    change: -10, climate: 0, effNew: 75, cropSave: 0, reuse: 0, growth: 0,
    mar: 0, harvest: 0, adopt: 0, target: 70, useWtf: false,
  };
  const b = engine.annual(base, false);
  const p = engine.annual(base, true);
  assert.equal(b.category, 'Semi-critical');
  assert.equal(p.category, 'Safe');
  assert.ok(p.stage < b.stage);

  const [series] = engine.daily([
    ['2026-01-01T18:30:00Z', -5],
    ['2026-01-02T06:30:00Z', -7],
    ['2026-01-02T18:30:00Z', -6],
  ]);
  assert.equal(series[0][0], '2026-01-02');
  assert.equal(series[0][1], -6);
});

// 5. API handler tests
await test('api: /api/v1/india/latest supports CORS, state filter & summary', async () => {
  let code;
  const headers = {};
  let body;
  const res = {
    setHeader: (k, v) => { headers[k] = v; },
    status: (s) => { code = s; return { end: () => {}, json: (d) => { body = d; } }; },
  };
  await indiaHandler({ method: 'GET', url: '/api/v1/india/latest?state=Goa' }, res);
  assert.equal(code, 200);
  assert.equal(headers['Access-Control-Allow-Origin'], '*');
  assert.ok(body.count >= 30, `Expected >= 30 Goa wells, got ${body.count}`);
  assert.ok(body.summary && typeof body.summary.outliers === 'number');
  assert.ok(body.stations.every(s => s.state === 'Goa'));
});

await test('api: /api/v1/goa/latest returns >= 30 stations live (or fallback)', async () => {
  let code;
  let headers = {};
  let raw = '';
  const res = {
    writeHead: (s, h) => { code = s; headers = h; return res; },
    end: (d) => { raw = d; },
  };
  await goaHandler({ method: 'GET' }, res);
  assert.equal(code, 200);
  assert.equal(headers['Access-Control-Allow-Origin'], '*');
  const body = JSON.parse(raw);
  assert.ok(body.stations.length >= 30, `Expected >= 30 Goa wells, got ${body.stations.length}`);
});

await test('api: /api/v1/assistant returns local mode cleanly without API key', async () => {
  let code;
  const headers = {};
  let body;
  const res = {
    setHeader: (k, v) => { headers[k] = v; },
    status: (s) => { code = s; return { end: () => {}, json: (d) => { body = d; } }; },
  };
  await assistantHandler({ method: 'POST', body: { question: 'Maharashtra drought' } }, res);
  assert.equal(code, 200);
  assert.equal(headers['Access-Control-Allow-Origin'], '*');
  assert.equal(body.mode, 'local');
});

console.log(`\nALL ${passed} TESTS PASSED`);
