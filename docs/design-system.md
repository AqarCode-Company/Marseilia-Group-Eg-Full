# The design system, and how a screen uses it

This is the guide issue #6 asks for: the visual principles the two apps are built on, where each
kind of decision lives, and the rules a new screen is reviewed against. `docs/palette.md` holds the
measured contrast pairs, `docs/typography.md` the font files and their licence, and
`docs/ui-inventory.md` the component library audit. This note is the part that ties them together.

## Principles

- **Charcoal, gold and a quiet neutral field.** The palette is sampled from the group's own site
  (`frontend/tokens.css`), not invented here. Gold is an accent and a fill; small text in gold is
  the one thing the palette cannot do accessibly, so text uses the 700 shade.
- **One surface, one border, one shadow.** A card is a white panel with a hairline and the small
  shadow. Elevation is information: it means "this floats above the page", not "this is important".
- **Arabic first.** The document is RTL, the body face is IBM Plex Sans Arabic, and the type scale
  carries Arabic's larger leading. English is a switch, not the default.
- **Density is the dashboard's job.** The dashboard is an operations workspace: dense tables, short
  rows, one action that matters per screen. The public site is editorial: photography, air,
  one call to action. They share tokens, not spacing.
- **Nothing is drawn twice.** A control that two screens need lives in `libs/ui`. A screen that
  hand-writes an icon, a select or a search box is the bug this system exists to prevent.

## Where a decision lives

| Decision | File |
| --- | --- |
| Colour, type, radius, shadow, motion, spacing step | `frontend/tokens.css` |
| Contrast evidence for every pair in both themes | `docs/palette.md` |
| Font files, ranges, licence position | `docs/typography.md` |
| Which component exists, and what it is for | `docs/ui-inventory.md` |
| Boundaries between app, feature and library | `docs/frontend-architecture.md` |
| This note: principles, icons, component states, responsive and RTL rules | `docs/design-system.md` |

A component never defines a colour, a radius, a shadow or a font size. It uses a token through the
utility classes in `tokens.css` (`bg-ink-50`, `text-danger-700`, `rounded-sm`, `text-sm`). There are
no arbitrary values in either app today (`text-[13px]`, `p-[7px]`, `#CF9C54` in a template), and a
review that finds one sends it back.

## Type

One scale, declared in `tokens.css` as `--text-xs` through `--text-6xl` with Arabic leading on each
step. Sizes are `rem`, set by the utility name, never by a pixel value:

| Step | Size | Line height | Used for |
| --- | --- | --- | --- |
| `text-xs` | 13px | 1.65 | table meta, timestamps, helper lines |
| `text-sm` | 14px | 1.75 | body in the dashboard, table cells, labels |
| `text-base` | 16px | 1.85 | public site body, dashboard fields |
| `text-lg` | 18px | 1.8 | card titles, lead paragraphs |
| `text-2xl` | 24px | 1.5 | the one `h1` a screen has |
| `text-3xl`+ | 30px+ | 1.4 | public site section headings and hero |

Headings use `font-display`; numbers that must line up use `<bdi class="numeric">`, which gives them
tabular figures and isolates them from the Arabic direction.

## Icons

**One library: Lucide, through `@ng-icons/core` and `@ng-icons/lucide`.** No emoji, no second set,
no hand-written `<svg>` in a screen.

- **Where it lives.** `libs/ui/src/lib/icon.component.ts`. The `ICONS` map in that file is the whole
  vocabulary: a screen passes `name="trophy"`, and TypeScript rejects a name that is not in the map.
  Adding an icon is an edit to that map, which is what keeps the set reviewable.
- **How it is drawn.** On Lucide's own 24px grid, with its own 2px stroke and round joins. A screen
  cannot pass a stroke width, a fill or a colour of its own; the icon takes `currentColor` from the
  text beside it.
- **Sizes.** Three, and only three: `sm` 16px (inside a compact button or a field), `md` 20px (a nav
  row, a header action, the default) and `lg` 24px (an empty state or a standalone mark).
- **Accessibility.** Decorative by default: an icon beside a word is `aria-hidden`, because the word
  carries the meaning. Pass `label` only when the icon is the only thing there, and then it renders
  `role="img"` with that accessible name. A button whose only content is an icon needs its own
  `aria-label` on the button.
- **Direction.** Lucide has no logical arrows. In this RTL product, "towards the start of the list"
  is the right arrow and "towards the end" is the left one, so the arrow follows reading order. An
  external link is `arrow-up-right` in both directions, because "out of the page" is not a reading
  direction. An arrow that means "onward" is `arrow-left` with `ltr:rotate-180`, which the public
  site's LTR mode uses to point the other way.
- **Self-hosted.** The icons are compiled into the app bundle from the npm package, the same way the
  fonts are served from the app's own origin. Nothing is fetched from a CDN at runtime, and there is
  no icon font to download.
- **Licence.** Lucide is ISC, `@ng-icons/*` is MIT. `docs/assets.md` records both.

```html
<!-- beside a word: hidden from the screen reader -->
<marseilia-icon name="search" size="sm" />

<!-- alone in a button: the button carries the name -->
<button type="button" aria-label="مسح البحث">
  <marseilia-icon name="x" size="sm" />
</button>
```

## Components

The shared classes in `tokens.css` (`.btn-primary`, `.field`, `.label`, `.card`, `.badge`, `.chip`)
are the vocabulary for anything with no behaviour. Anything with behaviour, state or a keyboard
contract is a component in `libs/ui`.

| Component | Selector | Use |
| --- | --- | --- |
| `IconComponent` | `marseilia-icon` | every icon in the product |
| `PageHeaderComponent` | `marseilia-page-header` | the one `h1`, its explanation and the screen's actions |
| `StatusBadgeComponent` | `marseilia-status-badge` | a status word plus its tone |
| `NoticeComponent` | `marseilia-notice` | the result of an action, in place |
| `EmptyStateComponent` | `marseilia-empty-state` | a list with nothing in it |
| `SkeletonComponent` | `marseilia-skeleton` | a placeholder at a known height |
| `DropdownComponent` | `marseilia-dropdown` | a menu of actions behind one button |
| `TooltipDirective` | `[appTooltip]` | the accessible hint |
| `SelectFieldComponent` | `marseilia-select` | a labelled select: filters and form pickers |
| `SearchFieldComponent` | `marseilia-search` | a labelled search box with its icon and clear action |
| `PaginationComponent` | `marseilia-pagination` | previous, «صفحة x من y», next, for any paged list |
| `DialogComponent` | `marseilia-dialog` | a modal that traps focus, locks the page and closes on Escape |
| `TabsComponent` | `marseilia-tabs` | a tablist with roving tabindex and arrow keys |
| `RichTextComponent` | `marseilia-rich-text` | a block body: four formatting buttons over a surface, with the source behind a toggle |

### States

Every interactive component answers the same way:

- **Default** — 1px `line-strong` boundary on the raised surface.
- **Hover** — the boundary or the fill moves one step; nothing moves on the page.
- **Focus visible** — a 2px accent outline with a 2px offset, on the control itself, never on a
  wrapper. `:focus-visible` is declared once in `tokens.css`.
- **Active** — one step darker than hover, no scale, no shadow change.
- **Disabled** — 50% opacity and no pointer events; the reason belongs in the copy beside it.
- **Loading** — the control keeps its width and its label; a skeleton or a progress bar says the
  work is happening. A button never changes size when its label changes.
- **Error** — `text-danger-700` for the message, the field keeps its focus ring, and the message
  sits under the field it belongs to.

### The select

`marseilia-select` renders a real `<select>` inside the shared field shell, with the chevron from
the icon set, the same border and focus ring as every other field, and the label bound to the
control's id. The native element is deliberate: on a 320px phone it opens the operating system's
picker, which is the only picker that behaves there, and it brings its keyboard, screen-reader and
autofill behaviour with it. A screen passes `label`, `options` and a `value` model; it does not
write an `<option>` or a chevron of its own. If the product ever needs a listbox, that change is
this one file.

### The dialog and the tabs

`marseilia-dialog` owns the shell and nothing else: it locks the page behind, moves focus into the
panel, keeps Tab inside it, closes on Escape and on a click outside, and gives focus back to
whatever opened it. The look is the caller's, through `panelClass`, `backdropClass` and
`overlayClass`, so a site with its own modal styling keeps it.

`marseilia-tabs` is a real tablist: `aria-selected`, roving tabindex, arrow keys plus Home and End.
The panel stays with the screen, which renders whatever the active value says.

One trap worth knowing: `@defer (when condition)` loads the content when the condition first turns
true and does **not** destroy it when the condition turns false. A modal wrapped that way stays on
screen after its close button fires. Nest the `@defer` inside an `@if` - the `@if` closes it, the
`@defer` keeps the chunk lazy.

### The body editor

`marseilia-rich-text` is the content block's body: bold, heading, bulleted list and paragraph over a
contenteditable surface, with «عرض الكود» opening the source over the same value. It holds HTML,
because the public pages render HTML, and it sanitises nothing: the page sanitises on save through
`sanitizeBlockHtml`, so both surfaces and any future caller go through the same allowlist.

The toolbar leans on `document.execCommand`, deprecated on paper and implemented everywhere we
target. That call is confined to one method, so replacing it with selection and range code later
does not touch a screen.

### The search field

`marseilia-search` is the labelled search box: the `search` icon at the leading edge, the field, and
a clear button that appears only when there is something to clear. The clear button needs the
screen's own word for "clear", because a component does not invent copy.

## Responsive behaviour

Measured at 320, 360, 390, 430, 768, 1024, 1280 and 1440.

- **320 to a laptop.** A table wider than the viewport becomes cards: the row's identity, its meta,
  its state and its actions, all on the card. A screen does not rely on sideways scrolling for an
  action, and a fixed sidebar becomes a scrollable pill row under the header.
- **The page never scrolls sideways.** `document.scrollWidth` equals `clientWidth` at every width;
  the only element allowed to scroll is the pill row, and it does so inside its own scroller.
- **Density changes, tokens do not.** The dashboard tightens padding and drops to `text-xs` for
  meta; it does not introduce a second colour or a second radius.

## RTL and LTR

- Logical properties only: `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`. A physical
  `left` or `right` in a component is a bug.
- Numbers, codes and phone numbers are wrapped in `<bdi class="numeric">` so a currency suffix or a
  bracket does not jump sides.
- Icons that carry direction follow reading order, not the left-to-right convention: see the arrow
  rule above.
- The dashboard ships Arabic only. The public site ships both, and its language switch is the only
  place direction changes.

## What this system does not have yet

Recorded here so the gap is deliberate rather than forgotten: a dialog or drawer (the dashboard
confirms destructive actions inline, in the row, on purpose), tabs, pagination as a component, and a
`/ui` showcase route (the specs are the executable examples). The remaining dashboard screens that
still carry their own header markup are the next adoption step, one screen at a time.
