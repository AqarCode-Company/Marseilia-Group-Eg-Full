/**
 * Refreshes the build-time project catalogue: the copy of the API's project endpoints that a
 * build without a reachable API prerenders from.
 *
 * A prerendered document is built once, so the project pages need their data during the build
 * rather than at request time. `npm run build:public` reads the API when MARSEILIA_API_URL is
 * set, and otherwise serves this file, so a clean checkout builds the same documents on a
 * machine that cannot reach the API at all - CI, and a laptop between deployments.
 *
 * The file is a capture, not a second source of truth: run this after the office publishes,
 * renames or re-describes a project, commit the diff, and the next build carries it.
 *
 *   MARSEILIA_API_URL=https://host/api/v1 npm run projects:catalogue
 *
 * The shapes are kept exactly as the API returns them, so the build serves what the API serves
 * and a change on the API side shows up as a diff here rather than as a silently different page.
 */
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const CATALOGUE_FILE = new URL('./projects-catalogue.json', import.meta.url);

async function getJson(url) {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status} ${response.statusText}`);
  }
  return response.json();
}

/** Reads the catalogue off a running API: the list the pages show, and each project's own page. */
export async function captureCatalogue(apiUrl) {
  const base = apiUrl.replace(/\/+$/, '');
  const listUrl = `${base}/public/projects`;
  const summaries = await getJson(listUrl);
  if (!Array.isArray(summaries) || summaries.length === 0) {
    throw new Error(`${listUrl} returned no projects; nothing to capture`);
  }

  const details = {};
  for (const summary of summaries) {
    details[summary.slug] = await getJson(`${listUrl}/${encodeURIComponent(summary.slug)}`);
  }

  return { capturedAt: new Date().toISOString(), source: listUrl, summaries, details };
}

async function main() {
  const base = (process.env['MARSEILIA_API_URL'] ?? 'http://127.0.0.1:5199/api/v1').replace(/\/+$/, '');
  const catalogue = await captureCatalogue(base);
  await writeFile(CATALOGUE_FILE, `${JSON.stringify(catalogue, null, 2)}\n`, 'utf8');
  console.log(
    `projects-catalogue: ${catalogue.summaries.length} projects from ${catalogue.source} -> ${CATALOGUE_FILE.pathname}`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
