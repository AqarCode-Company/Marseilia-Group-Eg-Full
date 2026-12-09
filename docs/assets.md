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
