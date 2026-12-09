// @ts-check
/**
 * Lint and boundary rules for the Marseilia Angular workspace.
 *
 * Two kinds of rule live here:
 *
 * 1. Correctness: the Angular, TypeScript and template rule sets.
 * 2. Architecture: the import rules that keep the apps and the libraries apart.
 *    They mirror scripts/check-boundaries.mjs, which also catches cycles that a
 *    per-file rule cannot see.
 *
 * Template accessibility findings are reported as warnings on purpose. Fixing them
 * means editing page templates, which is the work of the UI and QA issues, and
 * issue #5's axe matrix is the gate that measures them. Turning them into errors
 * here would only stop every unrelated commit.
 */
const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

/** Import paths that must never appear in a given area. */
const APP_BOUNDARIES = [
  {
    files: ['projects/public-site/**/*.ts'],
    forbidden: ['projects/dashboard', '../dashboard', '../../dashboard', '**/projects/dashboard/**'],
    message: 'The public site must not import from the dashboard app.',
  },
  {
    files: ['projects/dashboard/**/*.ts'],
    forbidden: ['projects/public-site', '../public-site', '../../public-site', '**/projects/public-site/**'],
    message: 'The dashboard must not import from the public site app.',
  },
];

const LIBRARY_RULES = {
  files: ['libs/**/*.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['projects/*', '**/projects/**'],
            message: 'A library must not import from either application. Pass data in through inputs.',
          },
          {
            group: ['@marseilia/*/src/**'],
            message: 'Import a library through its public API (its public-api.ts), not a deep path.',
          },
        ],
      },
    ],
  },
};

const DEEP_IMPORT_RULE = {
  files: ['projects/**/*.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['@marseilia/*/src/**', '**/libs/*/src/**'],
            message: 'Import a library through its public API (its public-api.ts), not a deep path.',
          },
        ],
      },
    ],
  },
};

const APP_BOUNDARY_RULES = APP_BOUNDARIES.map((boundary) => ({
  files: boundary.files,
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: boundary.forbidden,
            message: boundary.message,
          },
          {
            group: ['@marseilia/*/src/**', '**/libs/*/src/**'],
            message: 'Import a library through its public API (its public-api.ts), not a deep path.',
          },
        ],
      },
    ],
  },
}));

module.exports = tseslint.config(
  {
    ignores: ['dist/**', '.angular/**', 'node_modules/**', 'coverage/**', 'playwright-report/**', 'test-results/**'],
  },
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      // The tree already ships app-root and app-dropdown, and the newer primitives use
      // marseilia-*. Both prefixes are accepted rather than renaming every template.
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: ['app', 'marseilia'], style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: ['app', 'marseilia'], style: 'kebab-case' },
      ],
      // Renaming an output touches every consumer of the component, so this one is
      // reported for the UI run rather than fixed inside a lint change.
      '@angular-eslint/no-output-native': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended],
    rules: {
      // See the note at the top of this file: the axe matrix in issue #5 owns these.
      '@angular-eslint/template/alt-text': 'warn',
      '@angular-eslint/template/click-events-have-key-events': 'warn',
      '@angular-eslint/template/elements-content': 'warn',
      '@angular-eslint/template/interactive-supports-focus': 'warn',
      '@angular-eslint/template/label-has-associated-control': 'warn',
      '@angular-eslint/template/valid-aria': 'warn',
    },
  },
  {
    // The auth modal is being reworked for the language switch, so its dead `input`
    // import is reported here and cleaned up with that work instead of in this change.
    files: ['projects/public-site/src/app/core/auth-modal.component.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': 'warn',
    },
  },
  {
    files: ['**/*.spec.ts', 'e2e/**/*.ts', 'playwright.config.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  LIBRARY_RULES,
  DEEP_IMPORT_RULE,
  ...APP_BOUNDARY_RULES,
);
