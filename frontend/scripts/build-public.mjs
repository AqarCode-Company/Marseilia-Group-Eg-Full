/**
 * The public site's build, and the only thing that produces it.
 *
 * `ng build public-site` prerenders the pages, which means it reads their data while it builds
 * rather than when a visitor arrives. That is fine for the static pages, and it is the whole
 * point for the project pages: a crawler has to receive the project's name, copy and place in
 * the document, not an empty shell that fills itself in from the API afterwards. It also means
 * the build needs the project catalogue before it starts, and CI has no API and no database.
 *
 * So this script gives the build an API to read:
 *
 *   1. MARSEILIA_API_URL set: the catalogue is read from that API now, and the build points at a
 *      stand-in that answers the two project endpoints from that capture and passes every other
 *      request through to the same API. A production build therefore prerenders the copy the
 *      office has published today, and its other pages still get the live site bootstrap.
 *   2. No MARSEILIA_API_URL: the catalogue comes from `scripts/projects-catalogue.json`, the
 *      committed capture (refresh it with `npm run projects:catalogue`), and the stand-in answers
 *      the two project endpoints only. CI builds the same project documents offline.
 *
 * After the build it checks the documents it just wrote: every project's name, its place and the
 * start of its copy must be in the prerendered HTML. A build that produced the empty shell again
 * fails here instead of shipping.
 */
import { spawn, spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOGUE_FILE, captureCatalogue } from './projects-catalogue.mjs';

const FRONTEND = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(FRONTEND, 'dist', 'public-site', 'browser');
const NG = join(FRONTEND, 'node_modules', '@angular', 'cli', 'bin', 'ng.js');
const STAND_IN = join(FRONTEND, 'scripts', 'prerender-stand-in.mjs');

const upstream = (process.env['MARSEILIA_API_URL'] ?? '').trim().replace(/\/+$/, '') || null;

function fail(message) {
  console.error(`build-public: ${message}`);
  process.exit(1);
}

function run(command, args, env) {
  const result = spawnSync(command, args, { cwd: FRONTEND, env, stdio: 'inherit' });
  if (result.error) {
    fail(`${command} ${args.join(' ')} could not start: ${result.error.message}`);
  }
  if (result.status !== 0) {
    fail(`${command} ${args.join(' ')} exited ${result.status}`);
  }
}

function assertCatalogue(catalogue, where) {
  const slugs = (catalogue?.summaries ?? []).map((project) => project.slug);
  const missing = slugs.filter((slug) => !catalogue.details?.[slug]);
  if (slugs.length === 0 || missing.length > 0) {
    fail(
      `${where} holds ${slugs.length} projects${missing.length ? ` and no page for ${missing.join(', ')}` : ''}; ` +
        'run `npm run projects:catalogue` against the API that has them.',
    );
  }
  return slugs;
}

/** Starts the stand-in in its own process and resolves with the API URL it reports. */
function startStandIn(cataloguePath) {
  const child = spawn(process.execPath, [STAND_IN, cataloguePath, upstream ?? ''], {
    cwd: FRONTEND,
    stdio: ['ignore', 'pipe', 'inherit'],
  });

  const apiUrl = new Promise((resolve, reject) => {
    let buffered = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      buffered += chunk;
      const match = /^PRERENDER_API_URL=(\S+)$/m.exec(buffered);
      if (match) {
        resolve(match[1]);
      }
    });
    child.once('error', reject);
    child.once('exit', (code) => reject(new Error(`prerender-stand-in exited ${code}`)));
  });

  return { apiUrl, stop: () => child.kill() };
}

/** Angular writes a prerendered route as `<route>/index.html`; a missing file means it was not prerendered. */
function documentFor(route) {
  const file = join(DIST, route, 'index.html');
  return existsSync(file) ? readFileSync(file, 'utf8') : null;
}

/** Angular escapes the four characters that would otherwise end a text node; a match is either form. */
function containsText(html, text) {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  return html.includes(text) || html.includes(escaped);
}

function checkDocument(route, probes) {
  const html = documentFor(route);
  if (!html) {
    return [`/${route}: not prerendered, there is no ${route}/index.html`];
  }
  return probes
    .filter((probe) => !containsText(html, probe.text))
    .map((probe) => `/${route}: the document does not carry ${probe.what} (${probe.text.slice(0, 40)}...)`);
}

/** Every project page, and the list, must carry the copy rather than the empty state. */
function verifyProjectDocuments(catalogue) {
  const problems = [];

  problems.push(
    ...checkDocument(
      'projects',
      catalogue.summaries.flatMap((project) => [
        { text: project.nameAr, what: `${project.slug}'s name` },
        ...(project.locationNameAr ? [{ text: project.locationNameAr, what: `${project.slug}'s place` }] : []),
      ]),
    ),
  );

  for (const summary of catalogue.summaries) {
    const detail = catalogue.details[summary.slug];
    const probes = [
      { text: detail.nameAr, what: 'the project name' },
      ...(detail.locationNameAr ? [{ text: detail.locationNameAr, what: 'the place' }] : []),
      ...(detail.descriptionAr ? [{ text: detail.descriptionAr.slice(0, 60), what: 'the copy' }] : []),
    ];
    const route = `projects/${summary.slug}`;
    const routeProblems = checkDocument(route, probes);
    problems.push(...routeProblems);
    if (routeProblems.length === 0) {
      console.log(`build-public: /${route} carries ${probes.map((probe) => probe.what).join(', ')}`);
    }
  }

  return problems;
}

let catalogue;
let cataloguePath;
if (upstream) {
  // Read now and hand the capture to the stand-in from a temporary file: the build reflects the
  // API as it is, and the committed catalogue stays a decision someone made, not a build artifact.
  catalogue = await captureCatalogue(upstream);
  cataloguePath = join(tmpdir(), 'marseilia-projects-catalogue.json');
  await writeFile(cataloguePath, `${JSON.stringify(catalogue, null, 2)}\n`, 'utf8');
} else {
  cataloguePath = CATALOGUE_FILE.pathname;
  catalogue = JSON.parse(await readFile(CATALOGUE_FILE, 'utf8'));
}

const slugs = assertCatalogue(catalogue, upstream ?? cataloguePath);
console.log(
  `build-public: ${slugs.length} projects from ${
    upstream ?? `the committed catalogue captured ${catalogue.capturedAt}`
  }`,
);

const standIn = startStandIn(cataloguePath);

try {
  const apiUrl = await standIn.apiUrl;
  run(process.execPath, [NG, 'build', 'public-site'], { ...process.env, MARSEILIA_API_URL: apiUrl });
  run(process.execPath, ['scripts/client-routes.mjs'], process.env);

  const problems = verifyProjectDocuments(catalogue);
  if (problems.length > 0) {
    console.error('build-public: the prerendered project pages are missing their content:');
    for (const problem of problems) {
      console.error(`  ${problem}`);
    }
    process.exit(1);
  }
  console.log(`build-public: ${slugs.length} project pages and /projects prerendered with their copy`);
} finally {
  standIn.stop();
}
