import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { latest } from './functions/telemetry.mjs';

const root = new URL('./WebGIS_Project/', import.meta.url);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.geojson': 'application/geo+json', '.json': 'application/json' };
createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  if (path === '/api/v1/goa/latest') return latest(request, response);
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (!/^(index\.html|[\w-]+\.js|data\/[\w-]+\.(geojson|json))$/.test(file)) {
    return response.writeHead(404).end();
  }
  try {
    const bytes = await readFile(new URL(file, root));
    response.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-cache' });
    response.end(bytes);
  } catch {
    response.writeHead(404).end();
  }
}).listen(8181, '127.0.0.1', () => console.log('MapMyWater http://127.0.0.1:8181/'));
