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
  templateUrl: './price-history.page.html',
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
