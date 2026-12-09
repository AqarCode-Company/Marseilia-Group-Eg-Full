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
