# Group content inventory

What the group's own sites say about the group, and where each fact went in the seed. Read on
2026-12-09. Every line below is what a page states. Nothing is inferred, and no price or unit
spec appears anywhere because neither site publishes one.

## Sources

| Source | What it supplied |
| --- | --- |
| https://marseilia.com/ar/about | About paragraph, vision, mission, the three "لماذا مرسيليا" points, legal form in the footer |
| https://marseilia.com/ar/current-projects | The current projects and their location lines |
| https://marseilia.com/ar/achievements | The past projects and the malls, with location lines |
| https://marseilia.com/ar/project/&lt;slug&gt;/ (11 pages) | Per project: description, area, distances, amenities |
| https://marseilia.com/ar/contact-us | Branches with addresses and phones, the Jeddah map point, the 19071 hotline |
| https://marseilia.com/ | Hero heading, the "نشيّد لنبني حياة" heading, the group's social accounts |
| https://marseiliagp.com/ar/شركاتنا/ | The eight group companies and their Arabic one-liners |
| https://marseiliagp.com/about-us/ | Fields of activity, the slogan in English |
| https://madentee.com/marseilia/ | The Mahalla branch listing. Used only to check the contact rows that were already seeded |

The owner decided on 2026-12-09 that the site points at https://marseilia.com and that the older
site is retired, so `identity.groupWebsite` now carries the current URL. The older site stays in
this table only where it is the sole source of a fact: the companies list and the fields of
activity.

marseiliagp.com is the older WordPress site (footer © 2015, last news August 2020). Its site search
and `wp-sitemap.xml` both return HTTP 500, so its pages were read directly and the page and post
sitemaps were used to confirm there is no El Mahalla page. marseilia.com is the current site
(footer © 2026, same Xlab Software credit, same 19071 hotline, same Alexandria head office, same
chairman). Neither site mentions El Mahalla anywhere.

## Where each fact landed

| Content | Block | Key |
| --- | --- | --- |
| Group about paragraph, vision, mission | `about.intro` (appended) | `about.intro` |
| Fields of activity, the three "لماذا مرسيليا" points | `services.intro` (appended) | `services.intro` |
| Current and past projects with locations, areas, amenities | new block | `group.projects` |
| The branches the group lists | new block | `group.branches` |
| The eight group companies | new block | `group.companies` |
| Slogan as written on the about page | existing | `identity.groupSloganAr` |
| Slogan as written on the home page | new | `identity.groupSloganAltAr` |
| Home page hero heading | new | `identity.groupTaglineAr` |
| Years, project count, families, regions, legal form | existing (earlier pass) | `identity.groupExperienceAr`, `groupProjectsCountAr`, `groupFamiliesAr`, `groupRegionsAr`, `groupLegalForm` |
| Current official site URL | existing (earlier pass, internal) | `identity.groupWebsiteLive` |

## Projects

All rows are the group's projects. The seed states that in the block's opening line, because the
Mahalla office is not one of the branches marseilia.com lists and nothing here may read as if it
sold these projects.

### Current projects, https://marseilia.com/ar/current-projects

| Project | Location as stated | Facts as stated |
| --- | --- | --- |
| مرسيليا بيتش 5 | رأس الحكمة، الكيلو 210 | 140 فداناً، أكثر من 500 متر مطلة على البحر. Page: /ar/project/marseilia-beach-5-ras-el-hekma/ |
| حياة مرسيليا | الإسكندرية، تقاطع شارع مصطفى كامل مع الطريق الدولي الساحلي | أول مدينة رأسية، نسبة المباني لا تتعدى 60٪. Page: /ar/project/hayat-marseilia/ |
| جولدن يارد | قلب العاصمة الإدارية الجديدة | Page: /ar/project/golden-yard/ |
| كاسكاديا | 124.5 كم غرب الإسكندرية | Card only, no project page |
| شاطئ مرسيليا 5 | رأس الحكمة، طريق الإسكندرية - مطروح | Card only, no project page. May be the beach component of بيتش 5; the site lists it as its own card, so it is listed here as the site lists it |

### Past projects and malls, https://marseilia.com/ar/achievements

| Project | Location as stated | Facts as stated |
| --- | --- | --- |
| مرسيليا بيتش 4 | خليج سيدي عبد الرحمن، 124.5 كم غرب الإسكندرية و24 كم غرب العلمين | 140 فداناً. Page: /ar/project/marseilia-beach-4-sidi-abd-el-rahman/ |
| مرسيليا بوكيه | الكيلو 75 على طريق الإسكندرية - مطروح | Page: /ar/project/marseilia-bouquet/ |
| منتجع مرسيليا علم الروم | مرسى مطروح، 290 كم غرب الإسكندرية و429 كم من القاهرة | Page: /ar/project/marseilia-alam-el-roum-resort/ |
| منتجع بلو باي آسيا | العين السخنة، 140 كم من القاهرة عبر طريق القاهرة - العين السخنة | 58 فداناً. Page: /ar/project/bluebay-asia-elsokhna/ |
| فلورنس ميجا مول | داخل مشروع مرسيليا فلورنسا المنتزه، الإسكندرية، على شارع الملك | Page: /ar/project/florence-mega-mall/ |
| مرسيليا فلورانس المنتزه | الإسكندرية، شارع الملك بجوار قصر وحدائق المنتزه، 3 دقائق من الكورنيش | Page: /ar/project/marseilia-florence-el-montazah/ |
| مرسيليا لاند العلمين | الكيلو 107 على طريق الإسكندرية - مطروح | 159,600 متر مربع، المساحات الخضراء 80٪. Page: /ar/project/marseilia-land-el-alamein/ |
| مولات مرسيليا، الساحل الشمالي | مول مرسيليا لاند عند الكيلو 73، ومول مرسيليا بيتش 3 عند الكيلو 71 | More than 881 families in بيتش 2 served by لاند مول, more than 706 families in بيتش 3. Page: /ar/project/marseilia-malls-north-coast/ |

Amenities in the block are the amenity lists those pages print, trimmed of duplicates. Two of them
are printed in Latin on the Arabic page ("Sports Area", "Aqua Park") and appear in the block in
Arabic, since the same site uses those Arabic terms elsewhere.

## Branches, https://marseilia.com/ar/contact-us

| Branch | Address and phones as published |
| --- | --- |
| الإسكندرية (الرئيسي) | 17 ش سوريا فوق البنك التجاري الدولي (CIB)، رشدي. 03 5414202 / 03 5414203 / 03 5414204، موبايل 01001772467، فاكس 03 5414205 |
| القاهرة، مصر الجديدة | 154 ش العروبة. 02 24199213 / 02 24199215، موبايل 01000074712 |
| القاهرة، الشيخ زايد | طريق وصلة دهشور، بيفرلي هيلز، ذا ستريب مول، متجر F11. 02 38863820 / 02 38863821، موبايل 01061111137 |
| القاهرة، التجمع | 76 ش جامع الدول العربية فوق المصرف المتحد. 02 33365102 / 02 33352198، موبايل 01002590278 |
| جدة، السعودية | Map point 21.521561, 39.156177 only, no address or phone published |

The hotline 19071 appears in the header of every page on that site.

## Companies, https://marseiliagp.com/ar/شركاتنا/

That page sits on the older site, which is now retired, but it is still the only published list of
the group's companies: the current site has no companies page.

مرسيليا للاستثمار العقاري ش.م.م، مرسيليا تورز، مرسيليا بيتش للاستثمار السياحي ش.م.م، مرسيليا
لإدارة الأصول، أهداف للتنمية والمشروعات السياحية، البنيان المرصوص (المسؤولية الاجتماعية)، مدينة
عمر سعادة، فندق ايسترن المنتزه. The one-liners in the block are shortened from that page.

## Deliberately left out

- **Unit types, prices, payment plans, delivery dates.** Neither site publishes any. The seed's
  `flags.showPrices` stays `false`.
- **The group logo and the subsidiary logos.** The pages carry them, but the repo's recorded
  position is no mark without written permission, so `brand.logoAssetId` stays `NULL`. The project
  photographs in `public/img/` are a separate decision: they are the group's own renders, they are
  now seeded in `media.*` and used on the group page, and if that permission is not written down
  the four `media.*` rows go back to `NULL` and the files come out.
- **The group's social accounts** (facebook.com/Marseilia, instagram.com/Marseiliagp,
  linkedin.com/company/marseilia, youtube.com/user/marseiliagp, x.com/marseiliagp). They are the
  group's, not the office's, and putting them in the contact block would attribute them to the
  Mahalla office.
- **The animated counters on the home page.** Their target numbers are not in the served HTML, and
  the about page's "more than twenty years / 20+ projects / 10,000+ families" is the stated version
  of the same facts, so that is what the seed uses.
- **Investor relations, governance, media centre and news.** Group-level pages with nothing that
  belongs on a branch site, and news that stops in 2024.

## Conflicts and open points

1. **The Mahalla office is not on the group's site.** marseilia.com lists Alexandria, three Cairo
   branches and Jeddah. The office's existence rests on the owner's confirmation and the directory
   listings, not on the group's site. `flags.branchListedOnGroupSite` records that, and every group
   block says in its opening line that it is the group's.
2. **Resolved 2026-12-09: `identity.groupWebsite` now points at https://marseilia.com/.** The owner
   decided the older site is retired. The footer, header, about and group templates used to print
   `marseiliagp.com` as hardcoded text next to a link that came from this setting; they now print
   the host of the configured URL, so the label cannot drift from the link again.
3. **The hotline is the group's.** 19071 is in the header of marseilia.com and is also listed for
   the office on madentee.com, so the seeded `contact.hotline` is not wrong, but it is a group
   number rather than a line that rings only in the office.
4. **The group's Arabic about text is formal, the site's own copy is Egyptian colloquial.** The
   appended paragraphs keep the group's wording and are labelled رؤية المجموعة and رسالة المجموعة so
   the change of voice reads as a quotation rather than as the office's own copy.
5. **The three new blocks are not rendered yet.** The public site reads `about.intro`,
   `home.hero`, `services.intro` and `contact.note` only. `group.projects`, `group.branches` and
   `group.companies` are seeded and published, and each needs one line in the Angular page that
   should show it, plus a decision on where a projects section belongs.
