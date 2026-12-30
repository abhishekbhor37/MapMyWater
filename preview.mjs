import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { latest as goaLatest } from './functions/telemetry.mjs';
import indiaLatest from './api/v1/india/latest.mjs';
import assistantHandler from './api/v1/assistant.mjs';

const root = new URL('./WebGIS_Project/', import.meta.url);
const types = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.geojson': 'application/geo+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const port = Number(process.env.PORT) || 8181;
const host = process.env.HOST || '127.0.0.1';

createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  try {
    if (path === '/api/v1/goa/latest') return await goaLatest(request, response);
    if (path === '/api/v1/india/latest') return await indiaLatest(request, response);
    if (path === '/api/v1/assistant') return await assistantHandler(request, response);

    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!/^(index\.html|[\w-]+\.(js|css|svg|png|ico)|data\/[\w-]+\.(geojson|json))$/.test(file)) {
      return response.writeHead(404).end('Not found');
    }
    const bytes = await readFile(new URL(file, root));
    response.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    response.end(bytes);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return response.writeHead(404).end('Not found');
    }
    console.error('Preview server error:', error);
    response.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' })
      .end(JSON.stringify({ error: 'Internal preview server error' }));
  }
}).listen(port, host, () => console.log(`MapMyWater http://${host}:${port}/`));
