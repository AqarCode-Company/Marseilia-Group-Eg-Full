# The shared component library: what is there, and what belongs there

`frontend/libs/ui` (`@marseilia/ui`) is the only place a control lives once more than one screen
needs it. This note is the audit #8 asks for: what exists, how it is used, the conventions a new
component has to meet, and what is deliberately still local.

## What exists

| Export | Selector | Consumers today | Verdict |
| --- | --- | --- | --- |
| `PropertyCardComponent` | `marseilia-property-card` | properties list, home | Feature-specific. Stays: it renders a listing and nothing else. |
| `VerificationBadgeComponent` | `marseilia-verification-badge` | about | Kept for the public site, where it reads the site's own language store. |
| `WhatsAppButtonComponent` | `marseilia-whatsapp-button` | contact, home, request-property, sell-or-rent, property detail | Kept: one number, one message, one behaviour. |
| `EmptyStateComponent` | `marseilia-empty-state` | properties, projects, news, achievements | Kept. |
| `SkeletonComponent` | `marseilia-skeleton` | home, properties | Kept. |
| `RevealDirective` | `[appReveal]` | about, home, news, projects, achievements | Kept: reduced-motion aware. |
| `CountUpDirective` | `[appCountUp]` | home | Kept: one consumer, but it is animation, not layout, and it belongs with the others. |
| `DropdownComponent` | `marseilia-dropdown` | properties | Kept. Was `app-dropdown`; renamed to the library prefix. |
| `TooltipDirective` | `[appTooltip]` | site header | Kept. |
| `StatusBadgeComponent` | `marseilia-status-badge` | settings, content blocks, branches, projects | New. |
| `PageHeaderComponent` | `marseilia-page-header` | settings, content blocks, branches, projects, today, reports | New. |
| `IconComponent` | `marseilia-icon` | the dashboard shell, achievements, media manager, price history, the shared dropdown | New. One set (Lucide), three sizes, no emoji and no hand-written SVG left in the dashboard. |
| `SelectFieldComponent` | `marseilia-select` | properties list, leads list | New. The labelled select: native element, the set's chevron, the shared field shell, and a value accessor so a reactive form can use it. |
| `SearchFieldComponent` | `marseilia-search` | properties list, leads list | New. The labelled search box: the set's icon, and a clear action that needs the screen's own word for it. |

Two vocabularies travel with the status badge, because a status is a word plus a colour and both
were being copied per screen: `verificationLabel`/`verificationTone` and
`projectStatusLabel`/`projectStatusTone`. Unknown codes render as themselves in the neutral tone,
so a new status is visible as a missing label instead of silently looking like a confirmed one.

## What this changed

- Six dashboard screens stopped carrying their own header markup. Fifteen remain: the CRM and
  properties screens and every public-site page. They are the next adoption step, one screen at a
  time, because each public page has its own eyebrow and spacing and needs its own look.
- Four screens stopped carrying their own verification label and tone maps. They had already
  drifted: the dashboard called `Observed` «ملاحظ» while `@marseilia/content` calls it «مرصود».
  There is now one word for it.
- `app-dropdown` became `marseilia-dropdown`, so every export in the library shares one prefix.
- The library had no tests. It now has 13, covering the badge's tones and vocabularies, the page
  header's single `h1` and optional description, and the dropdown's `aria-expanded`, Escape and
  outside click.

## Conventions a new component must meet

1. Selector is `marseilia-<thing>`; directives are `[app<Thing>]`.
2. Standalone, `ChangeDetectionStrategy.OnPush`, inputs as signals (`input()`, `input.required()`),
   outputs as `output()`.
3. No API calls, no routing, no authentication state, no business rule. A component may render a
   label it is given; it may not decide what the label means.
4. No hidden language dependency. A component takes the wording it shows, or takes a `locale`, so
   the dashboard (Arabic only) can use it without inheriting the public site's language store.
5. Colours come from the token set through the utility classes already in `tokens.css`
   (`bg-success-50`, `text-danger-700`, ...). No hex values, no new palette entries.
6. Logical properties only: `ms-*`/`me-*`/`start-*`/`end-*`, never `ml-*`/`left-*`. Both apps ship
   RTL and the public site also ships LTR.
7. Keyboard first: visible focus, Escape closes an overlay, focus returns where it came from, and a
   primary touch control is at least 44px.
8. `prefers-reduced-motion` is honoured by anything that moves.
9. Promote only when a second real consumer exists. One screen with a need is a page component.

## Deliberately not done yet

- A component showcase route. The tests are the executable examples for now, and a `/ui` route in
  the dashboard would need a permission decision nobody has made. If the owner wants a visual
  reference, that is a small follow-up once the adoption below is finished.
- Buttons, fields, cards and badges as components. They are CSS component classes in `tokens.css`
  today (`btn-primary`, `field`, `card`, `badge`) with 17 to 90 usages per app. Turning them into
  components is a mechanical rewrite of every template for no behavioural gain; the class names are
  already the API. What was worth extracting is the markup that repeated with logic in it, which is
  what the status badge, the page header, the select and the search field are. A plain text input
  stays on the `.field` class: it has no behaviour to share.
- A dialog/drawer. The dashboard solves confirmation inline, in the row, on purpose: a mis-tap
  cannot delete a paragraph. A modal would be new behaviour, not an extraction.
- Property status tones. `properties-list` still maps them locally, because it is the only screen
  that needs the colours; the property status vocabulary belongs in the same place as the other two
  once a second screen needs it.
