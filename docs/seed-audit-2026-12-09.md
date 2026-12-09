# Seed audit, 2026-12-09

Every `SiteSetting` (47 rows) and every `ContentBlock` (7 rows) in `sql/seed/001_schema_objects.sql`
checked against the group's official sources, row by row. Where the seeded value and the value the
deployed database serves disagree, both are shown.

## What was compared

| Source | Read |
| --- | --- |
| https://marseilia.com/ar/ , /ar/about/ , /ar/current-projects/ , /ar/achievements/ , /ar/contact-us/ | 2026-12-09 |
| https://marseilia.com/ar/project/&lt;slug&gt;/ (11 pages) | 2026-12-09 |
| https://marseiliagp.com/ (older site: © 2015, news stops August 2020) | 2026-12-09 |
| https://madentee.com/marseilia/ (branch directory listing) | 2026-12-09 |
| The deployed database, `GET http://marseilia-gp.runasp.net/api/v1/public/site` | 2026-12-09, twice: 14:00 and 14:05 EET |

The deployed payload matters because the seed's guards are `INSERT ... WHERE NOT EXISTS`: a database
seeded by an earlier version of the file keeps that version's copy, so the file alone does not tell
you what the site shows.

**The database moved while this audit ran.** Between the two reads, `identity.groupWebsite` changed
from `https://marseiliagp.com/` to `https://marseilia.com/`, and `identity.relationAr` changed from
`فرع المحلة الكبرى التابع لمرسيليا جروب` to `فرع تابع لمرسيليا جروب`. Something else is deploying
or editing that database. The verdicts below are against the 14:05 read.

**Limit.** That endpoint serves public settings only. The five rows marked `IsPublic = 0`
(`identity.legalName`, `identity.altTradingNameAr`, `identity.groupProjectsAr`,
`identity.groupWebsiteLive`, `flags.branchListedOnGroupSite`) cannot be read back from it, and this
environment has no SQL connection to the database. Those five were checked against the sources only.

## Counts

| | Rows |
| --- | --- |
| Checked | **54** (47 settings + 7 blocks) |
| Correct as seeded | **39** |
| Outdated, corrected in this pass | **7** (4 source-backed, 3 by the owner's decision) |
| Flagged, not changed | **8** (no official source can settle them) |

Four of the corrections are source-backed and three carry the owner's decision of 2026-12-09 that
the city appears only inside the street address and in location prose, never in a title, a nav
line, a slogan, a meta value or the footer. All seven rewrite a row in a database seeded by an
earlier pass, and each statement in the seed quotes the exact text it replaces, so running it twice
changes nothing.

## Settings

| Key | Seeded | Deployed | Verdict |
| --- | --- | --- | --- |
| `identity.status` | `Probable` | `Probable` | correct, internal review state |
| `identity.tradingNameAr` | مرسيليا | same | correct, the name the site uses throughout, and the base of the site name |
| `identity.tradingNameEn` | Marseilia Real Estate | same | **flagged**: the group writes "Marseilia Group" and "Marseilia Real Estate Investment"; this short form is the office's own |
| `identity.groupNameAr` | مرسيليا جروب | same | correct, the group's own Arabic name; the current site also writes مجموعة شركات مرسيليا |
| `identity.groupWebsite` | https://marseiliagp.com/ | https://marseilia.com/ | **outdated, fixed** to https://marseilia.com/ in the seed and the migration |
| `identity.marseiliaRelation` | فرع تابع لمرسيليا جروب | same | correct by the owner's decision: the relation line renders in the footer, so it carries no city. Neither site mentions El Mahalla, so the statement itself still rests on him |
| `identity.servicesAr` | منتجعات سياحية، مراكز تجارية، ومشاريع سكنية | same | **outdated, fixed**: the group's about page states four fields of activity, not three project types |
| `identity.categoryAr` | مستشار عقارات | same | **flagged**: comes from the map listing, not from either site |
| `identity.linkedProjectAr` | كمباوند المحلة جراند فيو | same | **flagged**: no page on either site mentions this compound |
| `identity.legalName` | `NULL` | not served | correct, deliberately empty |
| `identity.altTradingNameAr` | الدلتا العقارية | not served | correct, internal note, nothing published |
| `identity.branchNameAr` | empty | empty | correct: the brand switch, empty means the trading name alone |
| `contact.phoneMobile` | 01066675512 | same | correct, matches the directory listing |
| `contact.phoneMobileAlt` | 01000006018 | same | correct, same listing |
| `contact.phoneMobileAlt2` | 01003227557 | same | correct, same listing |
| `contact.phoneLandline` | 0402253301 | same | correct, same listing |
| `contact.phoneLandlineAlt` | 0402230286 | same | correct, same listing |
| `contact.hotline` | 19071 | same | correct as a group number: it is in the header of every page of the group's site. See open point 1 |
| `contact.whatsapp` | 01066675512 | same | **flagged**: no site or listing publishes a WhatsApp number for the office |
| `contact.email` | M.mahalla@yahoo.com | same | **flagged**: the only listing that carries it hides the address behind a script, so it could not be re-read this pass. Carried from the earlier research |
| `contact.addressAr` | شارع شكري القواتلي، المحلة الكبرى، الغربية | same | correct, matches the listing |
| `contact.addressFull` | ١٠ شارع شكري القواتلي، الدور الأول، فوق البنك العربي الأفريقي الدولي، المحلة الكبرى | same | correct, matches the listing |
| `contact.lat` / `contact.lng` | 30.976935 / 31.1707868 | same | **flagged**: map listing only, no official source states coordinates |
| `contact.plusCode` | X5GC+Q8F | same | **flagged**: map listing only |
| `contact.hours` | الأحد – الخميس، ١٠:٠٠ ص – ٧:٠٠ م | same | correct, matches the listing |
| `brand.logoAssetId` | `NULL` | not served | correct, no mark without written permission |
| `flags.identityConfirmed` | `false` | `false` | correct, the identity details are still the owner's to confirm |
| `flags.showPrices` | `false` | `false` | correct, no site publishes a price |
| `flags.showProjects` | `false` | `false` | correct |
| `media.heroImageUrl` | `/img/hero-beach5.webp` | same | correct: the file is in `public/img/`, and the setting is what the hero reads |
| `media.heroImageAlt` | مرسيليا بيتش ٥، الساحل الشمالي | same | correct, matches the project name on the group's site |
| `media.aboutImageUrl` | `/img/about-florence.webp` | same | correct, same |
| `media.ogImageUrl` | `/img/hero-beach5.webp` | same | correct, same |
| `seo.siteName` | مرسيليا | same | **corrected by the owner's decision**: no city in a meta value. The site builds its name from `identity.tradingNameAr` and `identity.branchNameAr`, so this row only shows in the API payload |
| `seo.titleSuffix` | \| مرسيليا | same | **corrected by the owner's decision**, same reasoning |
| `identity.groupSloganAr` | نشيد لنبني حياة | same | correct, stated on the group's about page |
| `identity.groupExperienceAr` | أكثر من ٢٠ عاماً في الاستثمار والتطوير العقاري | same | correct, same page |
| `identity.groupProjectsCountAr` | أكثر من ٢٠ مشروعاً سياحياً وسكنياً ومدناً متكاملة | same | correct, same page |
| `identity.groupFamiliesAr` | أكثر من ١٠ آلاف أسرة في مشروعات المجموعة | same | correct, same page |
| `identity.groupRegionsAr` | الساحل الشمالي، مطروح، الإسكندرية، العين السخنة | same | correct, same page |
| `identity.groupLegalForm` | شركة مساهمة مصرية | same | correct, from the footer of the same site |
| `identity.groupProjectsAr` | four current projects | not served | correct, each name matches the current-projects page |
| `identity.groupWebsiteLive` | https://marseilia.com/ | not served | correct; its description no longer says the website setting is waiting on the owner |
| `flags.branchListedOnGroupSite` | `false` | not served | correct, the contact page lists Alexandria, three Cairo branches and Jeddah |
| `identity.groupSloganAltAr` | نشيّد لنبني حياة | same | correct, the home page heading |
| `identity.groupTaglineAr` | اعثر على منزل أحلامك | same | correct, the home page hero line |

## Blocks

| Block | Verdict |
| --- | --- |
| `about.intro` | **outdated, fixed**: the deployed first paragraph reads "مرسيليا من مرسيليا جروب … داخل المدينة", which drops both the branch and the city. The seed's version names them. The three group paragraphs below it match the about page |
| `home.hero` | **outdated, fixed**: deployed "شقق وفيلات ومحلات للبيع والإيجار من مرسيليا" against the seed's "… في المحلة الكبرى، من فرع مرسيليا" |
| `services.intro` | correct, identical in both, and its group paragraph matches the about page word for word |
| `contact.note` | correct, identical in both |
| `group.projects` | correct, identical in both; every project name, area and amenity line re-read on the current-projects, achievements and 11 project pages |
| `group.branches` | correct, identical in both; the contact page lists the same five branches with the same numbers |
| `group.companies` | correct, identical in both; the eight companies come from the older site's شركاتنا page, which is still the only published list of the group's companies |

## Open points

1. **19071 is the group's line.** It is in the header of every page on the group's site and is also
   listed for the office on the directory. Seeding it is not wrong, but it does not ring only in
   the office.
2. **The two `seo.*` rows are still served but nothing reads them.** `site-bootstrap.store.ts`
   composes the site name and the title suffix from `identity.tradingNameAr` and
   `identity.branchNameAr`. They now agree with the brand either way, so either delete both rows or
   leave them; the mismatch that used to be here is gone.
3. **The city now appears only in the street address and in location prose**, by the owner's
   decision of 2026-12-09. That is why `identity.marseiliaRelation` and the two `seo.*` rows lost
   it while `contact.addressAr`, `contact.addressFull`, the about and services copy and the group's
   own project locations keep it.
4. **The project photographs in `public/img/` belong to the group.** The recorded position is no
   mark or image without written permission. If that permission is not written down, set the four
   `media.*` rows back to `NULL` and take the files out; the site falls back to its branded surface
   by design.
5. **`identity.groupWebsite` now points at https://marseilia.com/** by the owner's decision on
   2026-12-09. The older site is still cited here and in `docs/group-content-inventory.md` where it
   is the only source of a fact.
