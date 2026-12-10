# @marseilia/content

The state every screen depends on before it can render: who the company is, which language the
visitor reads, and which theme they chose.

## What belongs here

| Export | Responsibility |
| --- | --- |
| `SiteBootstrapStore` | Loads `/api/v1/public/site` once and exposes the identity, the contact values, the published content blocks and the flags |
| `LanguageService` | The saved language, the `lang` and `dir` attributes, and the switch between Arabic and English |
| `I18nService` | Translates UI chrome via modular domain dictionaries under `i18n/ar/` and `i18n/en/` (`common`, `home`, `properties`, `pages`) |
| `ThemeService` | The saved theme, the system preference and the `?theme=` override |
| `verification.ts` | `VERIFICATION_LABELS`, `isPublishable` and `verificationHint`: the rule that an unconfirmed fact is labelled or hidden, never presented as fact |

## Rules

- The bootstrap is loaded in `provideAppInitializer`, so the header cannot flash an empty phone
  number and the SSR HTML carries the real values.
- A value that is missing is a valid state: the screen draws a token-based surface or hides the
  block. Nothing here invents a placeholder.
- The language and theme are applied before the first paint by the inline script in each
  `index.html`. The services own the same keys (`marseilia.lang`, `marseilia.theme`), so the two
  cannot disagree.
- No page copy lives here. Copy comes from the API as content blocks.

## Usage

```ts
const store = inject(SiteBootstrapStore);
readonly phone = store.hotline;
readonly intro = store.block('about.intro');
```

## Tests

The pure parts (`verification.ts`) are tested directly. The stores are exercised through the
pages that consume them and through the Playwright matrix, which runs each route in both
directions and both themes.
