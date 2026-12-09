/**
 * Marseilia Real Estate - Tailwind configuration.
 *
 * Tailwind v4 reads design tokens from tokens.css (@theme). This file exists for
 * the two things that still belong in JavaScript: explicit content globs for the
 * monorepo, and the plugin list. Do not add colours here. Add them to tokens.css,
 * so the website and the dashboard cannot drift apart.
 */
module.exports = {
  content: [
    './projects/public-site/src/**/*.{html,ts}',
    './projects/dashboard/src/**/*.{html,ts}',
    './libs/ui/src/**/*.{html,ts}',
    './libs/content/src/**/*.{html,ts}',
  ],
  plugins: [
    require('@tailwindcss/forms')({ strategy: 'class' }),
    require('@tailwindcss/typography'),
  ],
};
