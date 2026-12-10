import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { formatNumber } from '@marseilia/util';

/**
 * The pager the list screens share: previous, "page x of y", next.
 *
 * Every list in the dashboard was writing this block by hand, which is why two of them drifted
 * into different wording and a third grew a count line of its own. It renders nothing at all when
 * there is a single page, so a screen never has to decide whether a pager is worth showing.
 */
@Component({
  selector: 'marseilia-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalPages() > 1) {
      <nav class="flex flex-wrap items-center justify-center gap-2" [attr.aria-label]="ariaLabel()">
        <button
          type="button"
          class="btn-secondary"
          [disabled]="page() <= 1 || disabled()"
          (click)="step(-1)"
        >
          {{ previousLabel() }}
        </button>
        <span class="text-sm text-ink-700">
          صفحة <bdi class="numeric">{{ n(page()) }}</bdi> من
          <bdi class="numeric">{{ n(totalPages()) }}</bdi>
        </span>
        <button
          type="button"
          class="btn-secondary"
          [disabled]="page() >= totalPages() || disabled()"
          (click)="step(1)"
        >
          {{ nextLabel() }}
        </button>
      </nav>
    }
  `,
})
export class PaginationComponent {
  /** The page on screen, 1-based. */
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  /** True while the next page is loading, so a second click cannot land before the first. */
  readonly disabled = input(false);
  readonly ariaLabel = input('صفحات النتائج');
  readonly previousLabel = input('السابق');
  readonly nextLabel = input('التالي');

  /** Emits the page the person asked for, never a page outside the range. */
  readonly pageChange = output<number>();

  readonly n = formatNumber;

  step(delta: number): void {
    const next = this.page() + delta;
    if (this.disabled() || next < 1 || next > this.totalPages()) return;
    this.pageChange.emit(next);
  }
}
