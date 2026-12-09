# Typography: the files, where they are referenced, and their licence position

The site is Arabic first, so the type is self-hosted and committed. Nothing loads from a CDN and
Arabic has no system fallback: if a file is missing the page is wrong, not merely plainer.

## The families

| Family | Role | Weights shipped |
| --- | --- | --- |
| IBM Plex Sans Arabic | Arabic body text | 400, 500, 600 (Arabic range) and 400 (Latin range) |
| Cairo | Arabic display and headings | 600, 700 (Arabic) and 700 (Latin) |
| Montserrat | Latin text and figures | 400, 600, 700 |

## The files

Ten WOFF2 files, identical in both applications, so a page never fetches across apps:

```text
frontend/projects/public-site/public/fonts/     and
frontend/projects/dashboard/public/fonts/
  cairo-arabic-600-normal.woff2
  cairo-arabic-700-normal.woff2
  cairo-latin-700-normal.woff2
  ibm-plex-sans-arabic-arabic-400-normal.woff2
  ibm-plex-sans-arabic-arabic-500-normal.woff2
  ibm-plex-sans-arabic-arabic-600-normal.woff2
  ibm-plex-sans-arabic-latin-400-normal.woff2
  montserrat-latin-400-normal.woff2
  montserrat-latin-600-normal.woff2
  montserrat-latin-700-normal.woff2
```

## Where they are referenced

| Reference | File |
| --- | --- |
| `@font-face` rules, with `unicode-range` per script | `frontend/tokens.css` |
| Preloads for the four faces used above the fold | `frontend/projects/public-site/src/index.html`, `frontend/projects/dashboard/src/index.html` |
| Family and weight usage | the token layer in `frontend/tokens.css`, consumed by both apps |

Eight of the ten files are declared in `tokens.css`. Two are shipped but not referenced:
`cairo-arabic-600-normal.woff2` and `cairo-latin-700-normal.woff2`. Either a rule should use them
or they should come out of the two public folders; shipping a face nothing loads is weight in the
repository and a question at review time.

## Licence position

Cairo, IBM Plex Sans Arabic and Montserrat are published by their upstream projects under the SIL
Open Font License 1.1, which permits bundling and self-hosting, including in a commercial product,
provided the fonts are not sold on their own and any modified version keeps a different name.
These files are the upstream releases, unmodified.

What the repository does **not** yet hold is the licence text itself. Every other asset in this
repository has its source recorded in `docs/assets.md`; the fonts do not. Adding the three
`OFL.txt` files next to the fonts, or one `docs/fonts/LICENSE-*.txt`, closes that gap without
touching a single template.

## Rules

- Do not add a face that no rule uses, and do not preload a face that is not used above the fold.
- Keep the `unicode-range` per script so an Arabic page does not download the Latin cut of every
  family, and the reverse.
- Sizes are set in `rem` from the token scale. A component does not invent a font size.
- A missing file must never be replaced by a system font for Arabic; that is the failure this
  whole arrangement exists to prevent.
