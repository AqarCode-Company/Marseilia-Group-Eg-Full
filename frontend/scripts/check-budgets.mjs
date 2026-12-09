/**
 * The budgets from doc 05, enforced on the built output rather than trusted in review.
 * Public site: 180 kB initial JS gzipped. Dashboard: 450 kB.
 */
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const budgets = { 'public-site': 180 * 1024, dashboard: 450 * 1024 };
let failed = false;

for (const [app, budget] of Object.entries(budgets)) {
  const manifest = `dist/${app}/browser/.vite/manifest.json`;
  if (!existsSync(manifest)) {
    console.log(`${app}: no manifest at ${manifest}, skipping (build first)`);
    continue;
  }
  const entries = Object.values(JSON.parse(readFileSync(manifest, 'utf8'))).filter((e) => e.isEntry);
  const bytes = entries.reduce((sum, entry) => {
    const file = `dist/${app}/browser/${entry.file}`;
    return sum + (existsSync(file) ? gzipSync(readFileSync(file)).length : 0);
  }, 0);
  const ok = bytes <= budget;
  if (!ok) failed = true;
  console.log(`${app}: ${(bytes / 1024).toFixed(1)} kB gzipped of ${(budget / 1024).toFixed(0)} kB -> ${ok ? 'ok' : 'OVER BUDGET'}`);
}

process.exit(failed ? 1 : 0);
