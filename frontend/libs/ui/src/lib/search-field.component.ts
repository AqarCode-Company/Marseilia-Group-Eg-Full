import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { IconComponent } from './icon.component';

let nextId = 0;

/**
 * The product's search box: the label, the field, the icon at its leading edge, and a clear action
 * that appears only when there is something to clear.
 *
 * Both list screens had written this by hand, down to the timer that debounces the query, and they
 * had already drifted: one showed a magnifier, one did not, and neither could be cleared without
 * selecting the text. The debounce stays on the page, because how long to wait is the screen's
 * decision; everything the visitor sees and touches is here.
 *
 * `clearLabel` is required: a component renders the words it is given, it does not invent copy.
 */
@Component({
  selector: 'marseilia-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div class="min-w-0">
      @if (label()) {
        <label class="label" [for]="controlId()">{{ label() }}</label>
      }
      <div class="relative">
        <marseilia-icon
          name="search"
          size="sm"
          class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-500"
        />
        <input
          [id]="controlId()"
          class="field ps-10 pe-10"
          type="search"
          [placeholder]="placeholder()"
          [attr.aria-label]="label() ? null : ariaLabel()"
          [value]="value()"
          (input)="onInput($event)"
        />
        @if (value()) {
          <button
            type="button"
            class="absolute end-1 top-1/2 -translate-y-1/2 rounded-sm p-1.5 text-ink-500 hover:text-ink-900"
            [attr.aria-label]="clearLabel()"
            (click)="clear()"
          >
            <marseilia-icon name="x" size="sm" />
          </button>
        }
      </div>
    </div>
  `,
})
export class SearchFieldComponent {
  readonly label = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);
  readonly placeholder = input<string>('');
  /** The accessible name of the clear button, in the screen's own words. */
  readonly clearLabel = input.required<string>();
  readonly id = input<string | null>(null);

  readonly value = model<string>('');

  private readonly generatedId = `marseilia-search-${nextId++}`;

  readonly controlId = computed(() => this.id() ?? this.generatedId);

  onInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }

  clear(): void {
    this.value.set('');
  }
}
