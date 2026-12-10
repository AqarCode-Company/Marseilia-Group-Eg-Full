# Image assets

The photographs in `frontend/projects/public-site/public/img` are published by Marseilia Group
on its own site, https://marseilia.com, and are used here because this office is the group's
El Mahalla El Kubra branch and the branch owner asked for the group's own material. Nothing is
hotlinked: every file is downloaded into the repository and served from our own origin.

| File | Source | Used at | Transformation |
| --- | --- | --- | --- |
| `hero-beach5.webp` | https://marseilia.com/wp-content/uploads/2024/12/beach5-Gusto-2.jpg | home hero (`media.heroImageUrl`), social card (`media.ogImageUrl`) | resized to 1920px wide, webp q80, metadata stripped |
| `about-florence.webp` | https://marseilia.com/wp-content/uploads/2024/12/florence1.jpg | about page (`media.aboutImageUrl`) | resized to 1600px wide, webp q80, metadata stripped |
| `project-bluebay.webp` | https://marseilia.com/wp-content/uploads/2024/12/blueBay-5.jpg | project card | resized to 1400px wide, webp q80, metadata stripped |
| `project-land.webp` | https://marseilia.com/wp-content/uploads/2024/12/land-23.jpg | project card | resized to 1400px wide, webp q80, metadata stripped |
| `project-hayat.webp` | https://marseilia.com/wp-content/uploads/2024/11/hayat-marseilia.jpg | project card | resized to 900px wide, webp q80, metadata stripped |

Total weight: about 940 KB for all five.

If the branch ever stops being part of the group, or the group withdraws permission, delete these
files and empty the `media.*` settings: every slot falls back to the drawn brand surface, so
nothing breaks.

## Favicon

`docs/assets/favicon-source-published.png` is the icon artwork the group publishes on
https://marseilia.com/wp-content/uploads/2024/11/favicon.png (400x400), downloaded and kept
here unchanged as the source of record. As published it is a pale plate (#EAEAEA) with the
mark cut out in white, which reads as an almost blank square in a browser tab and loses the
mark entirely at 16px.

The shipped set keeps that geometry untouched and swaps only the two colours: the plate
becomes the group's own ink (#292828) and the mark stays white. Generated from the source at
16, 32, 48, 180, 192 and 512 px, an `favicon.ico` carrying 16/32/48, and a maskable 512 with
the mark inside the safe zone. No SVG is shipped: the source is raster, so a vector would be
invented geometry rather than the group's mark. Present in both apps' `public/` folders and
in both web app manifests.

### The shipped favicon.svg is a reconstruction

`frontend/projects/*/public/favicon.svg` is **not** the group's original artwork. The published
icon contains no solid shape to trace: its mark is a hairline drawn in near-white (240) on a
pale plate (224), about 260 near-white pixels in a 400x400 file, in 27 disconnected pieces.
A vector traced from that would be noise.

The SVG is therefore a reconstruction: the same reading of the mark (the long sweep down and
back up, the tail running to the right edge, the lower ribbon, and the square at the top
right) redrawn as three smooth strokes and a square on the group's ink plate (#292828) with
the mark in white. Two deliberate departures for legibility at 16px: the tail is heavier and
merges into the sweep instead of staying a hairline, and the lower ribbon is lifted clear of
the plate edge. Every raster size in both apps - the ico carrying 16/32/48, and the 16, 32,
48, 180, 192, 512 and maskable 512 - is generated from this one SVG, so the set stays
consistent. Replace the SVG with the group's own vector if they ever supply one, and
regenerate the rasters from it.

## Video

Both films are the group's own, downloaded from marseilia.com and re-encoded here. Nothing is
hotlinked.

| File in the repo | Source | Transformation |
| --- | --- | --- |
| `public/video/hero-1600.mp4` | https://marseilia.com/wp-content/uploads/2024/12/25projects-optimize.mp4 | h264, scaled to 1600px wide, audio stripped, CRF 30, faststart. 39.5 MB original, 5.7 MB shipped |
| `public/video/hero-720.mp4` | same clip | same encode at 720px wide for phones, 1.4 MB |
| `public/video/contact-us.mp4` | https://marseilia.com/wp-content/uploads/2024/11/contactUs.mov | h264, 852px wide, audio stripped, CRF 30, faststart. 15 MB original, 224 KB shipped |
| `public/img/contact-poster.webp` | a frame at 0:02 of the contact clip | webp, quality 76 |
| hero poster | `public/img/hero-beach5.webp`, the group's own photograph, not a frame from the clip | their film has a countdown number burned into every frame, which would sit behind the headline, so the poster is a still photograph instead |

Both play as the group plays them: autoplay, muted, loop, playsinline, `preload="metadata"`,
with background playback on mobile. The hero serves the 720 file to viewports under 640px and
the 1600 file above it, matching the two hero containers the group runs. Under
`prefers-reduced-motion: reduce` neither video autoplays: the hero falls back to the poster
still and the contact band to the poster image.

## Project photography

Ten photographs the group publishes for its own projects (Ras El Hekma beach 5, Hayat, and the
Arab United Emirates project), downloaded from marseilia.com, re-encoded to webp at two widths
each and served from the repo. Nothing is hotlinked. They stand in for photography of the
branch's own listings, which does not exist yet: where a card has no photograph of the actual
property it shows one of these under an "صورة توضيحية" label, so the picture is never read as
the listing itself.

| File in the repo | Source | Transformation |
| --- | --- | --- |
| `beach5-01-1402.webp`, `beach5-01-800.webp` | https://marseilia.com/wp-content/uploads/slider/cache/684d32debdb442e91fbe4d130310a32b/beach5-01.jpg | webp, quality 78, 283 KB across both widths |
| `beach5-02-1402.webp`, `beach5-02-800.webp` | https://marseilia.com/wp-content/uploads/slider/cache/2b4e1d8032bcbfc1958a233bb93be273/beach5-02.jpg | webp, quality 78, 178 KB across both widths |
| `beach5-03-1402.webp`, `beach5-03-800.webp` | https://marseilia.com/wp-content/uploads/slider/cache/8ad12be92998a9cb03c0c1088d0a0e1c/beach5-03.jpg | webp, quality 78, 268 KB across both widths |
| `beach5-gusto-1-1402.webp`, `beach5-gusto-1-800.webp` | https://marseilia.com/wp-content/uploads/slider/cache/c382bf490dbcf1be4a9cab8cf763569f/beach5-Gusto-1.jpg | webp, quality 78, 200 KB across both widths |
| `beach5-odore-1-1402.webp`, `beach5-odore-1-800.webp` | https://marseilia.com/wp-content/uploads/slider/cache/101094b49215f394030242ee38faaa92/beach5-Odore-1.jpg | webp, quality 78, 226 KB across both widths |
| `beach5-vista-1-1402.webp`, `beach5-vista-1-800.webp` | https://marseilia.com/wp-content/uploads/slider/cache/41985752b15317dfdbb0e11463b511c3/beach5-vista-1.jpg | webp, quality 78, 222 KB across both widths |
| `hayat02-1200.webp`, `hayat02-800.webp` | https://marseilia.com/wp-content/uploads/slider/cache/cc3e104babf739e29c6695ba87f66084/hayat02.jpg | webp, quality 78, 195 KB across both widths |
| `hayat03-1200.webp`, `hayat03-800.webp` | https://marseilia.com/wp-content/uploads/slider/cache/aed07f605cc59730ad60656f54e9ea89/hayat03.jpg | webp, quality 78, 243 KB across both widths |
| `hayat01-1200.webp`, `hayat01-800.webp` | https://marseilia.com/wp-content/uploads/slider/cache/bc48bd90fd8a47d6ea6e782082bd3633/hayat01.jpg | webp, quality 78, 212 KB across both widths |
| `arab-united-emirates01-800.webp`, `arab-united-emirates01-960.webp` | https://marseilia.com/wp-content/uploads/slider/cache/7587b5d9eb252a3c9d5e34ff9f20b104/arab-united-emirates01.jpg | webp, quality 78, 110 KB across both widths |

Used in `group.page.ts` (the six-figure project gallery, `srcset` at 800 and 1402/1200px) and
`hayat01-800.webp` as the property-card fallback in `libs/ui`. The hero poster
`public/img/hero-beach5.webp` comes from the same set.

Source pages: https://marseilia.com/project/marseilia-beach-5-ras-el-hekma/ and
https://marseilia.com/project/hayat-marseilia/.

## Brand logo: rights and usage record

| Item | Record |
| --- | --- |
| File | `frontend/projects/public-site/public/img/brand/marseilia-logo.png`, 168x140, 11 KB, PNG |
| Source | `https://marseilia.com/wp-content/uploads/2024/11/marseilia-real-estate-investment-logo.png`, downloaded unmodified on 2026-12-09 |
| Where it renders | `core/brand-mark.component.ts` only, which the header and the footer both use: 67x56 (53x44 on a phone) in the header, 67x56 in the footer |
| Written permission | **Not recorded.** No written authorization from Marseilia Group is held in this repository. The owner's confirmation is what would close this row, and it has not been given in writing. |
| Usage rule | Never upscale, redraw, recolour, crop or re-encode. Always keep the file's own 168:140 ratio and stay at or below 2x the source size. The header keeps 12px clear above and below the mark on desktop. |
| Accessible naming | The image is decorative (`alt=""`); the link around it carries the accessible name, and the Arabic name sits beside it as text. |
| Shared rendering | Closed: the mark is rendered by `core/brand-mark.component.ts` and nowhere else, so the header and the footer cannot drift. A new caller passes a size and, if it sits on a pale background, the dark plate; it never writes its own `<img>`. |

## Brand logo

`frontend/projects/public-site/public/img/brand/marseilia-logo.png` is the group's own logo, the
exact file their site serves in its header, downloaded unmodified. One component renders it,
`core/brand-mark.component.ts`, and the header and footer both call that component:

    https://marseilia.com/wp-content/uploads/2024/11/marseilia-real-estate-investment-logo.png

168x140 PNG, 11 KB. Rendered at 67x56 CSS pixels on desktop and 53x44 on a phone, always with the
file's own 168:140 ratio and never above 2x its source, with `width` and `height` attributes so
nothing reflows while it loads. It sits inside an 80px header row, leaving 12px clear above and
below on desktop and 18px on a phone. It is never upscaled, redrawn,
recoloured or cropped: there is no SVG and no larger copy on marseilia.com, marseiliagp.com or
madentee.com, and every other copy found is smaller. The Arabic name stays beside it in the
header and the footer because the wordmark inside the logo is small Latin text.

## Icons

The icon set is Lucide, installed from npm as `@ng-icons/lucide` with `@ng-icons/core` as its
Angular renderer, both pinned in `frontend/package.json`. Lucide is ISC licensed and ng-icons is
MIT; both permit bundling in a commercial product, and neither ships a licence file we are
required to redistribute beyond attribution, which this section is.

Nothing is fetched at runtime: the SVGs a screen uses are compiled into the app bundle, the same
way the WOFF2 files are served from the app's own origin rather than from a font CDN. There is no
icon font to download and no sprite request.

Which icons exist, at which sizes, and the rule that a screen never draws its own, is in
`docs/design-system.md`.
