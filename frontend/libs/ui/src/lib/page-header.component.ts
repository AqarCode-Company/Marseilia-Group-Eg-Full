import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A screen's title, its one line of explanation, and the actions that belong to the screen.
 *
 * Every dashboard screen had the same three lines of markup, with the same classes, and one of
 * them had already drifted to a smaller heading. The heading level is fixed at one because a page
 * has one h1; a section inside the page uses its own heading.
 */
@Component({
  selector: 'marseilia-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div class="min-w-0">
        <h1 class="font-display text-2xl font-bold text-ink-900">{{ title() }}</h1>
        @if (description()) {
          <p class="text-sm text-ink-600">{{ description() }}</p>
        }
      </div>
      <div class="flex flex-wrap gap-2">
        <ng-content />
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
}
