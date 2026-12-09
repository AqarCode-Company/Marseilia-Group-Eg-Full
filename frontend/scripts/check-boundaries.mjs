#!/usr/bin/env node
/**
 * The checks a per-file lint rule cannot make: the shape of the whole import graph.
 *
 * eslint's no-restricted-imports catches a forbidden specifier written in one file.
 * It cannot see a cycle that runs through five files, and it cannot tell you that a
 * library reached into an application through a path nobody predicted. This script
 * builds the real graph from the TypeScript sources and fails on either.
 *
 * Rules:
 *   1. Neither app may import the other app.
 *   2. A library may not import from projects/ at all.
 *   3. A library is imported through its public API (@marseilia/<lib>), never a deep path.
 *   4. No import cycles between workspace files.
 *
 * Run with `npm run lint`, or on its own with `node scripts/check-boundaries.mjs`.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const scanRoots = ['projects', 'libs'];
const libraryAlias = /^@marseilia\/([a-z-]+)$/;

/** Every .ts file in the workspace sources, skipping build output and specs of other areas. */
function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.angular') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (entry.endsWith('.ts') && !entry.endsWith('.d.ts')) out.push(full);
  }
  return out;
}

const files = scanRoots.flatMap((dir) => walk(join(root, dir)));
const fileSet = new Set(files);

/** Relative specifier -> the file it points at, or null when it is not a workspace file. */
function resolveRelative(fromFile, specifier) {
  const base = resolve(dirname(fromFile), specifier);
  for (const candidate of [base, `${base}.ts`, join(base, 'index.ts')]) {
    if (fileSet.has(candidate)) return candidate;
  }
  return null;
}

const importPattern = /(?:from\s+|import\s*\(\s*|import\s+)(['"])([^'"]+)\1/g;

function importsOf(file) {
  const source = readFileSync(file, 'utf8');
  const specifiers = new Set();
  for (const match of source.matchAll(importPattern)) specifiers.add(match[2]);
  return [...specifiers];
}

const graph = new Map();
const violations = [];

for (const file of files) {
  const edges = [];
  for (const specifier of importsOf(file)) {
    if (specifier.startsWith('.')) {
      const target = resolveRelative(file, specifier);
      if (target) edges.push(target);
      continue;
    }
    const alias = libraryAlias.exec(specifier);
    if (alias) {
      const publicApi = join(root, 'libs', alias[1], 'src', 'public-api.ts');
      if (fileSet.has(publicApi)) edges.push(publicApi);
      continue;
    }
    if (specifier.includes('/libs/') || specifier.startsWith('projects/') || specifier.startsWith('../projects/')) {
      violations.push(`${relative(root, file)} imports ${specifier}, which bypasses a public API`);
    }
  }
  graph.set(file, edges);
}

/** Rule 1 and 2: the direction between apps and libraries. */
const areaOf = (file) => {
  const rel = relative(root, file);
  if (rel.startsWith('projects/public-site')) return 'public-site';
  if (rel.startsWith('projects/dashboard')) return 'dashboard';
  if (rel.startsWith('libs/')) return 'lib';
  return 'other';
};

for (const [file, edges] of graph) {
  const from = areaOf(file);
  for (const target of edges) {
    const to = areaOf(target);
    if (from === 'public-site' && to === 'dashboard') {
      violations.push(`${relative(root, file)} imports the dashboard app`);
    }
    if (from === 'dashboard' && to === 'public-site') {
      violations.push(`${relative(root, file)} imports the public-site app`);
    }
    if (from === 'lib' && to !== 'lib' && to !== 'other') {
      violations.push(`${relative(root, file)} imports from projects/ (${to})`);
    }
  }
}

/** Rule 4: cycles, found with a three-colour depth-first search. */
const WHITE = 0;
const GREY = 1;
const BLACK = 2;
const colour = new Map(files.map((file) => [file, WHITE]));
const stack = [];

function visit(file) {
  colour.set(file, GREY);
  stack.push(file);
  for (const next of graph.get(file) ?? []) {
    const state = colour.get(next);
    if (state === GREY) {
      const start = stack.indexOf(next);
      const cycle = [...stack.slice(start), next].map((item) => relative(root, item));
      violations.push(`import cycle: ${cycle.join(' -> ')}`);
    } else if (state === WHITE) {
      visit(next);
    }
  }
  stack.pop();
  colour.set(file, BLACK);
}

for (const file of files) if (colour.get(file) === WHITE) visit(file);

if (violations.length) {
  console.error(`Import boundary check failed with ${violations.length} problem(s):`);
  for (const violation of violations) console.error(`  - ${violation}`);
  process.exit(1);
}

console.log(`Import boundary check passed: ${files.length} files, no forbidden edges, no cycles.`);
