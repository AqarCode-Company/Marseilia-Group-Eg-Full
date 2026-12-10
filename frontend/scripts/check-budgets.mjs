/**
 * The budgets from doc 05, enforced on the built output rather than trusted in review.
 * Public site: 180 kB initial JS gzipped. Dashboard: 450 kB.
 */
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const budgets = { 'public-site': 180 * 1024, dashboard: 450 * 1024 };
let failed = false;

for (const [app, budget] of Object.entries(budgets)) {
  const dir = `dist/${app}/browser`;
  const htmlPath = existsSync(`${dir}/index.csr.html`) ? `${dir}/index.csr.html` : `${dir}/index.html`;
  if (!existsSync(htmlPath)) {
    console.error(`${app}: missing built entry HTML under ${dir}`);
    failed = true;
    continue;
  }

  const html = readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+\.js)"/g)].map((m) => m[1]);
  const srcFirstMatches = [...html.matchAll(/<script[^>]+src="([^"]+\.js)"[^>]+type="module"/g)].map((m) => m[1]);
  const preloadMatches = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+\.js)"/g)].map((m) => m[1]);
  const files = [...new Set([...scriptMatches, ...srcFirstMatches, ...preloadMatches])];

  if (!files.length) {
    console.error(`${app}: no initial module scripts found in ${htmlPath}`);
    failed = true;
    continue;
  }

  let bytes = 0;
  for (const rel of files) {
    const clean = rel.replace(/^\//, '');
    const file = `${dir}/${clean}`;
    if (!existsSync(file)) {
      console.error(`${app}: referenced chunk ${file} does not exist`);
      failed = true;
      continue;
    }
    bytes += gzipSync(readFileSync(file)).length;
  }

  const ok = bytes <= budget;
  if (!ok) failed = true;
  console.log(`${app}: ${(bytes / 1024).toFixed(1)} kB gzipped of ${(budget / 1024).toFixed(0)} kB -> ${ok ? 'ok' : 'OVER BUDGET'}`);
}

process.exit(failed ? 1 : 0);
