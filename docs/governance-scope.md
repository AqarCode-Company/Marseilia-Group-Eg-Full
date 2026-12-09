# Governance and investor relations: scope

Does the corporate governance and investor-relations content belong on this site? This document
establishes what exists, what it would take, and the recommendation. The answer is a decision for
the owner; the reasoning is here so the decision can be made once.

## What exists officially

Read on 2026-12-09 from https://marseilia.com/.

| Item | Where it lives | What it is |
| --- | --- | --- |
| Investor relations | menu item on every page, Arabic and English | a section of the corporate site |
| Governance | menu item on every page, Arabic and English | a section of the corporate site |
| Financial statements 2025 | https://marseilia.com/governance/financial-statements-2025/ | a page of eight downloadable statements |
| Media centre, news, events | separate menu items | corporate communication, not governance |

The financial statements page lists eight documents, all hosted on the corporate domain under
`/wp-content/uploads/2025/01/`:

| Published label | Document |
| --- | --- |
| Q1, independent | القوائم المالية المستقلة وتقرير مراقب الحسابات عن الفترة 31-3-2025 |
| Q1, consolidated | القوائم المالية المجمعة 31-3-2025 وتقرير مراقب الحسابات |
| Q2, independent | مرسيليا المستقلة 30 يونيو 2025 |
| Q2, consolidated | القوائم المالية المجمعة 30-6-2025 |
| Q3, independent | القوائم المالية المستقلة 30-9-2025 |
| Q3, consolidated | القوائم المالية المجمعة 30-9-2025 |
| Q4, independent | القوائم المالية المستقلة 2025 |
| Q4, consolidated | القوائم المالية المجمعة 2025 |

Each label is a quarterly independent or consolidated statement, several with the auditor's report.
They are regulatory disclosures of the joint stock company, published in Arabic only.

## What this application has

Nothing. No route, no document library, no entity, no link. The public site covers the office's
listings and the group's identity, projects and branches; the dashboard is a CRM for property
enquiries.

## Why "not our site" is the likely answer

1. **Different publisher.** The statements are the issuer's regulatory disclosure. This site is
   run by one branch office. A visitor who finds a financial statement here cannot tell who
   published it, and the office cannot vouch for it.
2. **Nothing to add.** The value of the content is that it is the authoritative copy. Re-hosting
   it creates a second copy that can go stale the day a restatement is published, with no process
   here to notice.
3. **A liability surface.** A mirrored PDF that is out of date, or one that is replaced without
   the approval of the issuer, is a legal and reputational problem, and the fix is a document
   removal under pressure.
4. **No home for it.** There is no document library, no access rules, no per-document metadata and
   no audit trail in this application, so the acceptance criteria for "in scope" would all be new
   work on top of the CRM.
5. **It is not what the office sells.** The site exists so a visitor can find a property and ask
   about it. Governance content serves an investor, who is not the visitor here.

## Recommendation

**Out of scope.** Do not build a document library and do not mirror any statement. Instead:

1. One clearly labelled link, in the group section of `/group`, to
   https://marseilia.com/governance/financial-statements-2025/ with the label «الحوكمة
   والقوائم المالية على موقع المجموعة» and a note that it opens the group's official site. That
   gives an investor the route without this site pretending to be the publisher.
2. The same treatment for investor relations, pointing at the group's section rather than a copy.
3. No financial or legal document is stored, linked directly by file URL, or quoted anywhere in
   this application.

## If the owner decides it is in scope

The prerequisites, in order, so the decision can be costed:

1. Written approval from the issuer for the site to republish each document.
2. A document entity with title, type, reporting period, publication date, locale, file metadata,
   checksum and a source URL, plus an admin workflow with an audit trail.
3. A refresh process that detects a document that changed upstream and flags it rather than
   silently serving the old copy.
4. A named owner for the section, because the content changes on the issuer's calendar, not on
   this project's.
5. A legal review of the wording around the documents, including any statement about their
   currency.

## The decision

**Out of scope, and linked outbound.** Recorded on 2026-12-09: the answer this site takes is the
group's own, so the governance and investor-relations material stays where the issuer publishes it
and this site points at it.

What that means in the product:

- `/group` carries one clearly labelled block naming both the governance section and investor
  relations, in the visitor's language, each link opening the group's own page in a new tab with
  `rel="noopener noreferrer"`.
- No statement, board paper or investor document is stored here, linked by file URL, quoted or
  re-served. The links point at the group's pages, not at their PDFs.
- The four links were checked on 2026-12-09 and answer 200: `marseilia.com/marseilia-governance/`,
  `marseilia.com/investor-relations/` and the `/ar/` pair of each.

Nothing else is built. If the issuer later asks for the documents to live here, the prerequisites
above still apply and this section is the brief.
