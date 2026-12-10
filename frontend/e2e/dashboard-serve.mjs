/**
 * Serves the built dashboard the way it is deployed: static files under the /dashboard base
 * href, with the shell as the fallback for a deep link. The API is not proxied; the spec
 * answers those calls, and only the placeholder images come from here.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..', 'dist', 'dashboard', 'browser');
const apiRoot = resolve(import.meta.dirname, 'api-fixtures');
const port = Number(process.env.PORT ?? 4120);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

async function send(response, file) {
  const body = await readFile(file);
  response.writeHead(200, {
    'content-type': types[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  });
  response.end(body);
}

createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);

  // The placeholder images the hand-written fixtures point at.
  if (pathname.startsWith('/api-fixtures/')) {
    try {
      return await send(response, join(apiRoot, pathname.slice('/api-fixtures/'.length)));
    } catch {
      response.writeHead(404);
      return response.end('not found');
    }
  }

  const relative = pathname.replace(/^\/dashboard/, '') || '/';
  for (const candidate of [relative, join(relative, 'index.html'), '/index.html']) {
    try {
      return await send(response, join(root, candidate));
    } catch {}
  }
  response.writeHead(404);
  response.end('not found');
}).listen(port, '127.0.0.1');
