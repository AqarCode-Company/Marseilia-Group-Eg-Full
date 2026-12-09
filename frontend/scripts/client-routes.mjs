/**
 * The pages the browser renders itself, derived from the one place that declares them.
 *
 * The API host runs no Node process, so a clean URL that the public site prerenders is served as
 * the document the build produced, and a page that needs live data is served as the SPA shell.
 * That second list used to be a hand-kept array in Program.cs, which meant every new page was
 * missing from it until someone remembered - /news and /achievements answered the 404 document
 * for a week. This script reads the app's own route table and writes the list next to the shell,
 * so adding a page to the router is the only edit a new route needs.
 *
 * A parameter or the wildcard is not a segment the host can match on, so only literal first
 * segments are kept. The prerendered documents still win: the host checks for one first.
 */
import { readFile, writeFile } from 'node:fs/promises';

const SOURCE = new URL('../projects/public-site/src/app/app.routes.ts', import.meta.url);
const OUT = new URL('../dist/public-site/browser/client-routes.json', import.meta.url);
const MINIMUM_ROUTES = 5;

const source = await readFile(SOURCE, 'utf8');
const paths = [...source.matchAll(/\bpath:\s*'([^']*)'/g)].map((match) => match[1]);

const segments = [
  ...new Set(
    paths
      .map((path) => path.split('/')[0])
      .filter((segment) => segment.length > 0 && segment !== '**' && !segment.startsWith(':')),
  ),
].sort();

// A parser that silently finds nothing would ship an empty list and 404 the whole site.
if (segments.length < MINIMUM_ROUTES) {
  throw new Error(
    `client-routes: found ${segments.length} routes in ${SOURCE.pathname}, expected at least ${MINIMUM_ROUTES}. Has the route table changed shape?`,
  );
}

await writeFile(
  OUT,
  `${JSON.stringify({ generatedFrom: 'projects/public-site/src/app/app.routes.ts', routes: segments }, null, 2)}\n`,
  'utf8',
);

console.log(`client-routes: ${segments.length} pages -> ${OUT.pathname}`);
