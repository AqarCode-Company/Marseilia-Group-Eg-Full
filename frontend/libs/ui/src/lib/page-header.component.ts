import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  input,
} from '@angular/core';

/**
 * Marks the markup a screen hands the page header as its explanation.
 *
 * An explanation is not always a sentence: a count that follows the filter, a reference code that
 * needs bidi isolation inside Arabic, a stage badge. Those cannot travel through a string input, so
 * a screen projects them and this directive is how the header knows to render the line around them.
 */
@Directive({ selector: '[marseiliaPageHeaderNote]' })
export class PageHeaderNoteDirective {}

/**
 * A screen's title, its one line of explanation, and the actions that belong to the screen.
 *
 * Every dashboard screen had the same three lines of markup, with the same classes, and one of
 * them had already drifted to a smaller heading. The heading level is fixed at one because a page
 * has one h1; a section inside the page uses its own heading.
 *
 * The explanation arrives in one of two shapes, never both: a plain sentence through `description`,
 * or the screen's own markup on an element carrying `marseiliaPageHeaderNote`.
 */
@Component({
  selector: 'marseilia-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <header class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-ink-0 p-5 shadow-sm sm:p-6">
      <div class="min-w-0 space-y-1">
        <h1 class="font-display text-2xl font-bold tracking-tight text-ink-900">{{ title() }}</h1>
        @if (description()) {
          <p class="text-sm leading-relaxed text-ink-600">{{ description() }}</p>
        } @else if (hasNote()) {
          <p class="text-sm leading-relaxed text-ink-600"><ng-content select="[marseiliaPageHeaderNote]" /></p>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <ng-content />
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);

  private readonly note = contentChild(PageHeaderNoteDirective);

  /** Whether the screen projected its own explanation. Without one, the line is not rendered. */
  readonly hasNote = computed(() => this.note() !== undefined);
}
