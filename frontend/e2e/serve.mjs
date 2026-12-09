/**
 * Serves the built public site the way it is deployed: static files, with the shell as the
 * fallback for a route that has no prerendered document.
 *
 * The Angular SSR server is deliberately not used here. It validates the Host header, so a
 * matrix run against 127.0.0.1 or localhost:4100 is answered with a 400 instead of a page.
 * Static serving also matches production, where the site is served as files behind a host.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..', 'dist', 'public-site', 'browser');
/**
 * The API answers are fixtures captured from the live API, not live calls.
 * A layout matrix must not depend on a remote service being up or fast, and a page
 * that renders the same bytes every run is a page whose screenshots can be compared.
 * Recapture with: curl $MARSEILIA_API_URL/public/site > e2e/api-fixtures/public/site.json
 */
const apiRoot = resolve(import.meta.dirname, 'api-fixtures');
const port = Number(process.env.PORT ?? 4100);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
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

  if (pathname.startsWith('/api/v1/')) {
    const name = pathname.replace('/api/v1/', '').replace(/\//g, '-');
    try {
      await send(response, join(apiRoot, `${name}.json`));
    } catch {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end('{}');
    }
    return;
  }

  const target = normalize(join(root, pathname));
  if (!target.startsWith(root)) {
    response.writeHead(403).end('forbidden');
    return;
  }

  try {
    const info = await stat(target);
    await send(response, info.isDirectory() ? join(target, 'index.html') : target);
    return;
  } catch {
    // A route without its own prerendered document gets the shell and routes on the client.
  }

  try {
    await send(response, join(root, 'index.html'));
  } catch {
    response.writeHead(404).end('not found');
  }
}).listen(port, () => {
  console.log(`public site served from ${root} on http://localhost:${port}`);
});
