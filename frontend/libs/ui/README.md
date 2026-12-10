# @marseilia/ui

The presentational component library shared by the public site and the dashboard.

## What belongs here

A component that renders and emits, with no HTTP, no routing assumptions, no authentication
state and no business rules. Data comes in through typed inputs, intent goes out through
outputs. If a component needs the API, it takes the data as an input instead.

A component belongs here when at least two real screens use it. A widget that only the property
list needs stays in that feature.

## Public API

`libs/ui/src/public-api.ts` is the only entry point. Nothing outside this library imports from
`libs/ui/src/lib/*` directly, and `npm run lint` fails if it does.

| Export | What it does |
| --- | --- |
| `PropertyCardComponent` | One property summary: image, price, area, bedrooms, reference code |
| `VerificationBadgeComponent` | The small honesty label for a value that is not confirmed |
| `WhatsAppButtonComponent` | A WhatsApp link that normalises the number before it builds the URL |
| `EmptyStateComponent` | Title, message and projected actions for an empty list |
| `SkeletonComponent` | A loading placeholder at a given height |
| `DropdownComponent` | The product's one dropdown: panel, chevron, keyboard behaviour |
| `IconComponent` | The product's one icon: Lucide, on its own grid, at three sizes |
| `SelectFieldComponent` | The product's one select: label, native element, the set's chevron, form-ready |
| `SearchFieldComponent` | The product's one search box: the set's icon and a clear action |
| `RevealDirective` | Entrance animation on scroll, skipped under `prefers-reduced-motion` |
| `CountUpDirective` | Counts a figure up once it scrolls into view |
| `TooltipDirective` | The accessible title/hint treatment |

## Usage

```ts
import { EmptyStateComponent } from '@marseilia/ui';

@Component({
  imports: [EmptyStateComponent],
  template: `
    <marseilia-empty-state title="لا توجد نتائج" message="جرّب فلاتر تانية">
      <a routerLink="/properties" class="btn-primary">كل العقارات</a>
    </marseilia-empty-state>
  `,
})
export class Example {}
```

## Conventions

- Standalone components, `ChangeDetectionStrategy.OnPush`, signal inputs and outputs.
- Semantic HTML first. ARIA only where native semantics cannot express the state.
- Visible focus, a real accessible name, and keyboard operation for anything interactive.
- Logical properties for RTL and LTR: `ms-`, `me-`, `ps-`, `pe-`, never `left` or `right`.
- Colours and spacing come from the shared tokens in `frontend/tokens.css`, never a literal.

## Tests

```bash
npx ng test ui --watch=false
```

Specs sit beside each component. They cover the default and set states, and the behaviour that
can regress without a browser, such as which statuses render a badge at all.

## Known gaps

There is no button, field, dialog, tabs or pagination primitive yet, so the apps use the `.btn-*`
and `.field` classes directly. The auth modal in the public site is a hand-written dialog. Those
are recorded in `docs/frontend-architecture.md` under known exceptions.
