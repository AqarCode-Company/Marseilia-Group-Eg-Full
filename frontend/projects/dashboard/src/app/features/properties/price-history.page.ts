import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { AdminPropertyListItem, PROPERTY_STATUS_LABELS, PriceChangeItem } from '@marseilia/models';
import { formatDateTime, formatPrice } from '@marseilia/util';
import { IconComponent, NoticeComponent } from '@marseilia/ui';

/**
 * Every price and status change on one listing, newest first. This is the answer to
 * "who dropped the price and when", which is the question that starts most arguments
 * in an office, so it reads from the history rows and not from the current value.
 */
@Component({
  selector: 'marseilia-price-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NoticeComponent, IconComponent],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">تاريخ الأسعار</h1>
          <p class="text-sm text-ink-600">
            @if (property(); as p) {
              <bdi class="numeric" dir="ltr">{{ p.referenceCode }}</bdi> · {{ p.titleAr }}
            } @else {
              كل تغيير في السعر أو الحالة بيتسجل بتاريخه ومين عمله.
            }
          </p>
        </div>
        <div class="flex gap-2">
          @if (property(); as p) {
            <a [routerLink]="['/properties', p.id, 'edit']" class="btn-secondary">تعديل البيانات</a>
          }
          <a routerLink="/properties" class="btn-secondary">رجوع للقائمة</a>
        </div>
      </header>

      @if (error()) {
        <marseilia-notice tone="danger" [message]="error() ?? ''">
          <button type="button" class="btn-secondary" (click)="load()">جرّب تاني</button>
        </marseilia-notice>
      }

      @if (loading()) {
        <div class="card space-y-2 p-4">
          @for (row of [1, 2, 3]; track row) {
            <div class="h-10 animate-pulse rounded-sm bg-ink-100"></div>
          }
        </div>
      } @else if (rows().length === 0) {
        <div class="card p-8 text-center">
          <p class="font-display text-lg font-bold text-ink-900">مفيش تغييرات مسجلة لسه</p>
          <p class="mt-1 text-sm text-ink-600">
            أول تغيير في السعر أو الحالة هو اللي هيفتح السجل ده. السعر الابتدائي بيتسجل مع أول
            تعديل.
          </p>
        </div>
      } @else {
        <div class="card overflow-x-auto">
          <table class="table-dense w-full">
            <thead class="bg-ink-50 text-ink-600">
              <tr>
                <th scope="col">التاريخ</th>
                <th scope="col">السعر القديم</th>
                <th scope="col">السعر الجديد</th>
                <th scope="col">الحالة</th>
                <th scope="col">ملاحظة</th>
                <th scope="col">مين عمله</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.changedAt + '-' + $index) {
                <tr>
                  <td class="whitespace-nowrap text-xs text-ink-600">{{ when(row.changedAt) }}</td>
                  <td>
                    <bdi class="numeric">{{ price(row.oldPrice) }}</bdi>
                  </td>
                  <td>
                    <bdi
                      class="numeric font-semibold"
                      [class.text-success-600]="increased(row)"
                      [class.text-danger-700]="decreased(row)"
                    >
                      {{ price(row.newPrice) }}
                    </bdi>
                  </td>
                  <td class="text-xs">
                    @if (row.oldStatus && row.oldStatus !== row.newStatus) {
                      <bdi>{{ statusLabel(row.oldStatus) }}</bdi>
                      <marseilia-icon name="arrow-left" size="sm" class="mx-1 text-ink-500" />
                      <bdi>{{ statusLabel(row.newStatus) }}</bdi>
                    } @else {
                      {{ row.newStatus ? statusLabel(row.newStatus) : '—' }}
                    }
                  </td>
                  <td class="text-xs text-ink-600">{{ row.note ?? '—' }}</td>
                  <td class="text-xs text-ink-600">{{ row.changedByUserName ?? '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="text-xs text-ink-500">السجل بيعرض آخر ٢٠ تغيير، ومش بيتمسح ولا بيتعدل.</p>
      }
    </section>
  `,
})
export class PriceHistoryPage implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);
  readonly id = input<string | null>(null);

  readonly rows = signal<PriceChangeItem[]>([]);
  readonly property = signal<AdminPropertyListItem | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly when = (value: string) => formatDateTime(value);
  readonly price = (value: number | null) => formatPrice(value);
  readonly statusLabel = (code: string | null) =>
    code ? (PROPERTY_STATUS_LABELS[code] ?? 'حالة غير معروفة') : '—';
  readonly increased = (row: PriceChangeItem) => (row.newPrice ?? 0) > (row.oldPrice ?? 0);
  readonly decreased = (row: PriceChangeItem) => (row.newPrice ?? 0) < (row.oldPrice ?? 0);

  private propertyId = 0;

  /** Inputs are bound after construction and before ngOnInit; never read them earlier. */
  ngOnInit(): void {
    const raw = this.id() ?? this.route.snapshot.paramMap.get('id');
    const id = Number(raw);
    if (!Number.isFinite(id) || id <= 0) {
      this.loading.set(false);
      this.error.set(`رقم العقار غير صحيح في اللينك (${raw ?? 'بدون رقم'}).`);
      return;
    }

    this.propertyId = id;
    this.load();
    this.api.getProperty(id).subscribe({
      next: (property) => this.property.set(property),
      error: () => this.property.set(null),
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.priceHistory(this.propertyId).subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل تاريخ الأسعار.');
      },
    });
  }
}
