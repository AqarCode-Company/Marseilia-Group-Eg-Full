#!/usr/bin/env node
/**
 * Two checks that keep the documentation set honest:
 *   1. every relative link in a Markdown file points at a file that exists;
 *   2. every maintained document under docs/ is listed in docs/README.md.
 *
 * Run with `node scripts/check-docs.mjs`. CI runs it after the build.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const skip = new Set(['node_modules', 'dist', '.angular', '.git', 'playwright-report', 'test-results']);

function markdownFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (skip.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) markdownFiles(full, out);
    else if (entry.endsWith('.md')) out.push(full);
  }
  return out;
}

const files = markdownFiles(root);
const problems = [];
const linkPattern = /\[[^\]]*\]\(([^)#\s]+)(?:#[^)]*)?\)/g;

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(linkPattern)) {
    const target = match[1];
    if (/^(https?:|mailto:|tel:)/.test(target)) continue;
    const resolved = resolve(dirname(file), target);
    try {
      statSync(resolved);
    } catch {
      problems.push(`${relative(root, file)} links to ${target}, which does not exist`);
    }
  }
}

const index = readFileSync(join(root, 'docs', 'README.md'), 'utf8');
const docs = readdirSync(join(root, 'docs'), { recursive: true })
  .map((entry) => String(entry).replaceAll('\\', '/'))
  .filter((entry) => entry.endsWith('.md') && entry !== 'README.md');

for (const doc of docs) {
  if (!index.includes(doc)) problems.push(`docs/${doc} is not listed in docs/README.md`);
}

if (problems.length) {
  console.error(`Documentation check failed with ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`Documentation check passed: ${files.length} Markdown files, links resolve, index complete.`);
