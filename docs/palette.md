# Palette and contrast

Base colours are the Elementor global colours of the group's current site,
https://marseilia.com, read on 2026-12-09:

| Token | Hex | Source |
| --- | --- | --- |
| ink / brand-900 | `#292828` | `--e-global-color-astglobalcolor2` |
| gold / accent-500 | `#CF9C54` | `--e-global-color-astglobalcolor0` |
| second gold / secondary-500 | `#DAB200` | `--e-global-color-astglobalcolor1` |
| white | `#FFFFFF` | `--e-global-color-astglobalcolor3` |
| surface | `#F6F8F5` | `--e-global-color-astglobalcolor4` |

Type there is IBM Plex Sans Arabic (Arabic) and Montserrat (Latin). Both are self-hosted here as
WOFF2 and preloaded; nothing loads from Google.

## Contrast, light theme

| Pair | Ratio | Use |
| --- | --- | --- |
| `#292828` on `#FFFFFF` | 14.70 | body and headings |
| `#292828` on `#F6F8F5` | 13.77 | body on the page wash |
| `#5B5856` on `#FFFFFF` | 7.06 | muted text |
| `#5B5856` on `#F6F8F5` | 6.61 | muted text on the wash |
| `#FFFFFF` on `#292828` | 14.70 | primary button |
| `#292828` on `#CF9C54` | 5.98 | gold button, badge |
| `#292828` on `#DAB200` | 7.25 | secondary accent fill |
| `#8A6430` on `#FFFFFF` | 5.32 | gold text and links |
| `#8A6430` on `#F6F8F5` | 4.98 | gold text on the wash |
| `#CF9C54` on `#FFFFFF` | 2.46 | **fails for text**: fills and rules only |
| `#DAB200` on `#FFFFFF` | 2.03 | **fails for text**: fills and markers only |

## Contrast, dark theme

Page `#141413`, raised surface `#1F1D1B`, border `#3A3735`.

| Pair | Ratio |
| --- | --- |
| `#F3F1EE` on `#141413` | 16.35 |
| `#F3F1EE` on `#1F1D1B` | 14.90 |
| `#B9B3A9` on `#141413` | 8.85 |
| `#B9B3A9` on `#1F1D1B` | 8.07 |
| `#CF9C54` on `#141413` | 7.49 |
| `#CF9C54` on `#1F1D1B` | 6.83 |
| `#141413` on `#CF9C54` | 7.49 |
| `#DAB200` on `#141413` | 9.08 |

Every text pair is at or above 4.5:1 in both themes. The two golds are used as fills, rules and
large marks in the light theme because neither passes for small text on white; where gold text is
needed the darker `#8A6430` carries it.

The theme is stored under `marseilia.theme` and applied by an inline script in both `index.html`
files before the first paint, so a saved dark theme does not flash white. `?theme=dark` or
`?theme=light` overrides it for a single visit, which is how the screenshots are taken.
