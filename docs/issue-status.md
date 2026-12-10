# Issue status against main

What is on `main` today, not what was planned. A PR number means the pull request was merged; an
issue stays open when part of its required work is still missing.

| Issue | Status | Evidence on main | What is left |
| --- | --- | --- | --- |
| #1 Listing filters in the URL | done | #41 | — |
| #2 Filters collapsible on mobile | done | the disclosure below `lg` with its `aria-expanded` trigger, merged in c59f9d9; PR #42 stays open only because the token cannot close it | — |
| #3 Logo authorization and assets | not done | #31, #37, #38, #39 | the owner's written authorization for the group's mark, or removal in favour of the wordmark |
| #4 Self-hosted fonts | done | #32, and the eight WOFF2 files referenced by `tokens.css` and both entry documents exist under `public/fonts/` | — |
| #5 Responsive RTL/LTR matrix and unit tests | done, one gap in proof | #24 (CRM write-path tests) and #27 (`frontend/e2e/*`, `frontend/playwright.config.ts`, merge 743eeef) | the matrix has not been run to green in this environment, which has no browsers installed |
| #6 Design system | not done | #57 (one header, one badge), Lucide through `marseilia-icon` replacing every emoji and hand-written SVG in the dashboard, `marseilia-select` and `marseilia-search` in the list filter bars, `docs/design-system.md` | the dialog, tabs and pagination primitives, the remaining form selects, the public site's text arrows, and the visual matrix run |
| #7 Feature boundaries | done | #26 | — |
| #8 Shared UI library | not done | #57, #58, #59 | the remaining dashboard screens still carry their own header markup |
| #9 Responsive layouts | not done | #2 covers the filters only | page composition, forms, tables and states across both apps |
| #10 READMEs | done | #28 | — |
| #11 Root README | done | #29 | — |
| #12 Documentation set | done | #30 | — |
| #13 Source-of-truth content map | done | #21, #33, #36, #45 | — |
| #14 Project catalogue | done | #49 | — |
| #15 News archive and publishing | not done | #50 (archive, detail page, source requirement) | admin create, edit, draft, publish, archive; there is no admin news controller |
| #16 Corporate profile | not done | #34 (verification), #46 (wording and English rows) | the owner's decision on the unverified homepage counters, then aligning the profile copy to the official text |
| #17 Branch directory | done | #48, #53 | — |
| #18 Achievements | not done | #52 (records with an order, no images) | dashboard management for the records |
| #19 Governance and investor relations | not done | #35 (scope and recommendation) | the owner's decision on whether this belongs in the product |
| #20 Content accuracy | done | #40, #46 | — |
