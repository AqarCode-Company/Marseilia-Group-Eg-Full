# Content parity with marseilia.com

What the group's official site publishes, where each item lives in this application, and what is
still missing. Read on 2026-12-09 from https://marseilia.com/ar/ and https://marseilia.com/, with
the per-page notes already recorded in [`group-content-inventory.md`](group-content-inventory.md).

## Scope rule

Two content scopes, never mixed.

- **Corporate (group).** The identity, slogan, vision, mission, projects, achievements, branches,
  companies and governance of Marseilia Group. Held in `identity.group*` settings and in the
  `group.*` content blocks, and rendered on `/group` and `/about`.
- **Branch (this office).** The El Mahalla El Kubra office's own address, phones, WhatsApp, hours
  and description. Held in `contact.*` settings and rendered on `/contact`, the header and the
  footer.

The office is a branch of the group, and it is **not** one of the branches the group lists. Every
group block says so in its opening line.

## Status legend

| Status | Meaning |
| --- | --- |
| Verified | Published from the official source, and the app shows it |
| Needs confirmation | Published from the official source, but the owner has not confirmed the value or the reuse |
| Missing | The official site has it, this application does not |
| Out of scope | Officially published, and deliberately not on this site (see [`governance-scope.md`](governance-scope.md)) |

## Sections

| Official section | Locale | Where it maps here | Scope | Status |
| --- | --- | --- | --- | --- |
| Home, hero and the "نشيّد لنبني حياة" heading | ar | `home.hero` block, `identity.groupTaglineAr` | Corporate | Verified |
| Home, the three "لماذا مرسيليا" points | ar | `home.why` block, rendered on `/` and `/about` | Corporate | Verified |
| Home, the figures (branches, projects, years, investment value, land bank, families, portfolio) | ar | `identity.groupExperienceAr`, `groupProjectsCountAr`, `groupFamiliesAr`; the counters on `/` are parsed out of those sentences | Corporate | Needs confirmation: the published figures animate in the browser and are absent from the served HTML, so only the three that the about page states in words are used |
| Home, current projects carousel | ar | `group.projects` block plus the six photographs in `public/img/projects` | Corporate | Verified |
| Home, "آخر المستجدات" (news) | ar | nothing | Corporate | Missing |
| About, the company paragraph, vision and mission | ar | `about.intro` block | Corporate | Verified |
| About, the "why" trio | ar | `home.why` block, shared with the home page | Corporate | Verified |
| About, slogan | ar | `identity.groupSloganAr` (`نشيد لنبني حياة`) and `identity.groupSloganAltAr` (`نشيّد لنبني حياة`) | Corporate | Verified: the site uses both forms, so both are stored and the group page prints the home form |
| About, board of directors | ar, en | nothing | Corporate | Missing |
| About, social responsibility | ar, en | `group.companies` block mentions البنيان المرصوص | Corporate | Partial |
| Our projects, current projects list | ar | `group.projects` block | Corporate | Verified |
| Achievements, past projects and malls | ar | `group.projects` block | Corporate | Verified |
| Project detail pages, 11 of them | ar | nothing: `/projects/:slug` is a placeholder | Corporate | Missing |
| Media centre: gallery, videos, Marseilia parties, events | ar, en | nothing | Corporate | Missing |
| Investor relations | ar, en | `/group` link to the group's own page | Corporate | Out of scope: linked outbound, nothing stored |
| Governance and financial statements | ar, en | `/group` link to the group's own page | Corporate | Out of scope: linked outbound, nothing stored |
| News | ar, en | nothing | Corporate | Missing |
| Contact us, the branch directory | ar, en | `group.branches` block, rendered on `/group` | Corporate | Verified |
| Contact us, the hotline 19071 | ar, en | `contact.hotline` setting | Corporate number, shown as the office's | Needs confirmation: it is the group's hotline, not a line that rings only in the office |
| The office's own address, phones, hours | neither site lists it | `contact.*` settings, `/contact`, header, footer | Branch | Verified against the owner's details |
| Footer: the legal form, the social accounts | ar, en | nothing | Corporate | Missing |

## Projects

Every project the official site shows, and whether this application has a record for it.

| Official project | Official facts | Where it maps here | Status |
| --- | --- | --- | --- |
| مرسيليا بيتش 5 | رأس الحكمة، الكيلو 210، 140 فداناً | `group.projects` block, photographs | Verified as copy, Missing as a record |
| حياة مرسيليا | الإسكندرية، مصطفى كامل مع الطريق الدولي، أول مدينة رأسية | `group.projects` block, photographs | Verified as copy, Missing as a record |
| جولدن يارد | العاصمة الإدارية الجديدة | `group.projects` block, photographs | Verified as copy, Missing as a record |
| كاسكاديا | 124.5 كم غرب الإسكندرية | `group.projects` block | Verified as copy, Missing as a record |
| شاطئ مرسيليا 5 | رأس الحكمة، طريق الإسكندرية مطروح | `group.projects` block | Verified as copy, Missing as a record |
| مرسيليا بيتش 4 | خليج سيدي عبد الرحمن | `group.projects` block | Verified as copy |
| مرسيليا بوكيه | الكيلو 75، طريق الإسكندرية مطروح | `group.projects` block | Verified as copy |
| منتجع مرسيليا علم الروم | مرسى مطروح | `group.projects` block | Verified as copy |
| منتجع بلو باي آسيا | العين السخنة، 58 فداناً | `group.projects` block | Verified as copy |
| فلورنس ميجا مول | مرسيليا فلورنسا المنتزه، الإسكندرية | `group.projects` block | Verified as copy |
| مرسيليا فلورانس المنتزه | شارع الملك، المنتزه | `group.projects` block | Verified as copy |
| مرسيليا لاند العلمين | الكيلو 107، 159,600 متر مربع | `group.projects` block | Verified as copy |
| مولات مرسيليا، الساحل الشمالي | مول لاند الكيلو 73، مول بيتش 3 الكيلو 71 | `group.projects` block | Verified as copy |

No unit types, prices, payment plans or delivery dates are published on the official site, and
none appear here. `flags.showPrices` stays false.

## Branches

| Official branch | What is published | Where it maps here | Status |
| --- | --- | --- | --- |
| الإسكندرية (الرئيسي) | 17 ش سوريا، رشدي، ثلاثة أرقام أرضية، موبايل، فاكس | `group.branches` block | Verified as copy, Missing as a record |
| القاهرة، مصر الجديدة | 154 ش العروبة، رقمان، موبايل | `group.branches` block | Verified as copy, Missing as a record |
| القاهرة، الشيخ زايد | بيفرلي هيلز، ذا ستريب مول، F11 | `group.branches` block | Verified as copy, Missing as a record |
| القاهرة، التجمع | 76 ش جامع الدول العربية | `group.branches` block | Verified as copy, Missing as a record |
| جدة، السعودية | إحداثيات على الخريطة فقط، لا عنوان ولا تليفون | `group.branches` block | Verified: the missing values are left absent rather than invented |

## What the matrix says

1. **The group's prose and lists are in.** About, the why trio, the slogan, the projects and the
   branches are published from the official source, and the office's own contact facts are kept
   apart from them.
2. **Nothing the group publishes is a structured record.** Projects, achievements and branches are
   HTML inside three content blocks. There is no project, achievement or branch entity, so nothing
   can be reordered, filtered, given a detail page, or carry a source URL, a verification date or
   an image approval.
3. **Four whole sections are absent:** media centre, news, board and social responsibility, and
   the project detail pages.
4. **The figures are the weakest claim.** Three of the seven home counters are stated in words on
   the about page and are used; the other four (total investment value, developed land, branch
   count, portfolio) are animated in the browser with no value in the served HTML, so they are not
   published here at all.

## Editing without a deploy

Settings are editable through `PUT /api/v1/admin/settings`, which writes an `AuditLog` row and
carries a verification status per row. Content blocks were seed-only on `main` at `c5a20c1`; the
admin content endpoint added for this issue is what makes the blocks editable from the dashboard
with an audit trail. Until that endpoint is deployed, a block changes through a migration.

## Keeping parity

- A new official section is added to this table in the same pull request that implements it, with
  its status and its source.
- A section that is deliberately not implemented is marked Out of scope with the reason, never
  left out of the table.
- `docs/seed-audit-2026-12-09.md` records the seeded rows against their sources; a re-read of the
  official site updates both files.
