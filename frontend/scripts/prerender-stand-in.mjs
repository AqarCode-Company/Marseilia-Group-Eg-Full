/**
 * The API the prerender reads, running in its own process.
 *
 * A prerendered page fetches its data while the site builds, so the build needs something at
 * MARSEILIA_API_URL. This serves the two public project endpoints from a catalogue file, and -
 * when an upstream API is given - passes every other request through to it, so the site bootstrap
 * that fills the header and footer still comes from the real API.
 *
 * It is a separate process on purpose. The build blocks its own event loop while the prerender
 * worker runs, so a server living in the build's process never answers: the page's request hangs
 * until Angular's 30 second extraction timeout aborts the build. Its own process answers normally.
 *
 *   node scripts/prerender-stand-in.mjs <catalogue.json> [upstream-api-url]
 *
 * It prints `PRERENDER_API_URL=<url>` on the line where it starts listening, and stops when its
 * parent does.
 */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const [cataloguePath, upstream] = process.argv.slice(2);
if (!cataloguePath) {
  console.error('prerender-stand-in: usage: prerender-stand-in.mjs <catalogue.json> [upstream-api-url]');
  process.exit(1);
}

const catalogue = JSON.parse(readFileSync(cataloguePath, 'utf8'));
const apiUrl = (upstream ?? '').trim().replace(/\/+$/, '') || null;

function sendJson(response, status, body) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
  });
  response.end(payload);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  const path = url.pathname;

  if (path === '/api/v1/public/projects') {
    sendJson(response, 200, catalogue.summaries);
    return;
  }

  const detail = /^\/api\/v1\/public\/projects\/([^/]+)$/.exec(path);
  if (detail) {
    const project = catalogue.details[decodeURIComponent(detail[1])];
    if (project) {
      sendJson(response, 200, project);
    } else {
      sendJson(response, 404, { title: 'Not Found', status: 404 });
    }
    return;
  }

  if (!apiUrl) {
    sendJson(response, 404, { title: 'Not Found', status: 404 });
    return;
  }

  try {
    const target = `${apiUrl}${path.replace(/^\/api\/v1/, '')}${url.search}`;
    const passthrough = await fetch(target, {
      headers: {
        accept: request.headers.accept ?? 'application/json',
        ...(request.headers['accept-language'] ? { 'accept-language': request.headers['accept-language'] } : {}),
      },
    });
    const body = Buffer.from(await passthrough.arrayBuffer());
    response.writeHead(passthrough.status, {
      'content-type': passthrough.headers.get('content-type') ?? 'application/json',
      'content-length': body.length,
    });
    response.end(body);
  } catch (error) {
    console.error(`prerender-stand-in: ${request.url} could not reach ${apiUrl}: ${error.message}`);
    sendJson(response, 502, { title: 'Bad Gateway', status: 502 });
  }
});

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  console.log(`PRERENDER_API_URL=http://127.0.0.1:${port}/api/v1`);
});
