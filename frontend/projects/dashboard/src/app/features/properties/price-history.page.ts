import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'marseilia-price-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="space-y-4">
      <h1 class="font-display text-2xl font-bold text-ink-900">تاريخ الأسعار</h1>
      <div class="card p-6 text-sm text-ink-600">
        بيتقري من <code class="numeric">GET /api/v1/admin/properties/{{ id() }}/price-history</code>.
        كل صف: التاريخ، السعر القديم، السعر الجديد، ومين اللي غيّره.
      </div>
      <a routerLink="/properties" class="btn-secondary">رجوع للقائمة</a>
    </section>
  `,
})
export class PriceHistoryPage {
  readonly id = input<string | null>(null);
}
