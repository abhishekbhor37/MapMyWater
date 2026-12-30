import { readFileSync } from 'node:fs';

const SNAPSHOT_URL = new URL('../../WebGIS_Project/data/national-wells.json', import.meta.url);
let cachedData = null;

function loadData() {
  if (cachedData) return cachedData;
  try {
    cachedData = JSON.parse(readFileSync(SNAPSHOT_URL, 'utf8'));
  } catch {
    cachedData = null;
  }
  return cachedData;
}

function sendJson(res, status, payload) {
  if (typeof res.setHeader === 'function' && typeof res.status === 'function') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(status).json(payload);
  }
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise(resolve => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let raw = '';
    req.on('data', chunk => { if (raw.length < 16000) raw += chunk; });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); } catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

function buildContext(question, selectedId) {
  const data = loadData();
  if (!data?.stations?.length) return 'No snapshot loaded.';
  const q = String(question || '').toLowerCase();
  const stations = data.stations;
  const states = new Set(stations.map(s => s.state));
  const districts = new Set(stations.map(s => `${s.state}|${s.district}`));
  const matches = stations.filter(s =>
    (selectedId && s.id === selectedId) ||
    (s.name.length >= 4 && q.includes(s.name.toLowerCase())) ||
    (s.district.length >= 4 && q.includes(s.district.toLowerCase())) ||
    (s.state.length >= 4 && q.includes(s.state.toLowerCase()))
  ).slice(0, 12);

  return JSON.stringify({
    importedAt: data.importedAt,
    totalWells: stations.length,
    states: states.size,
    districts: districts.size,
    complete: Boolean(data.complete),
    matchedStations: matches.map(s => ({
      name: s.name,
      district: s.district,
      state: s.state,
      levelMeters: s.latest?.levelMeters,
      observedAt: s.latest?.observedAt,
      quality: s.quality || 'ok',
    })),
  });
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    if (typeof res.setHeader === 'function' && typeof res.status === 'function') {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      return res.status(204).end();
    }
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Use POST' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Cleanly signal frontend to use the instant local grounded engine
    return sendJson(res, 200, { mode: 'local', configured: false });
  }

  const body = await readBody(req);
  const question = String(body?.question || '').trim().slice(0, 500);
  if (!question) {
    return sendJson(res, 400, { error: 'Question is required' });
  }

  const context = buildContext(question, body?.selectedId);
  const systemPrompt =
    'You are MapMyWater AquaBot, a concise groundwater engineering assistant for India. ' +
    'Answer strictly using the supplied CGWB/NWDP JSON context and established CGWB GEC-2015 concepts. ' +
    'Never invent live readings, station values, or official IMD drought declarations. ' +
    'If a reading is flagged outlier_extreme (>200 m), warn the user. Keep replies crisp (max 140 words).';

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: `Context: ${context}\n\nQuestion: ${question}` }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 320 },
        }),
      }
    );
    if (!response.ok) {
      return sendJson(res, 200, { mode: 'local', configured: true, fallbackReason: `HTTP ${response.status}` });
    }
    const result = await response.json();
    const answer = result?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!answer) {
      return sendJson(res, 200, { mode: 'local', configured: true, fallbackReason: 'Empty reply' });
    }
    return sendJson(res, 200, { mode: 'llm', answer });
  } catch (error) {
    return sendJson(res, 200, { mode: 'local', configured: true, fallbackReason: error.message });
  }
}
