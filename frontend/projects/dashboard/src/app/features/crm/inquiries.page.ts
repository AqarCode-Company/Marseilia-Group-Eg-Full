import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { InquiryListItem, PagedResult, inquiryKindLabel } from '@marseilia/models';
import { formatDateTime, formatEgyptianPhone, formatNumber } from '@marseilia/util';

@Component({
  selector: 'marseilia-inquiries',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './inquiries.page.html',
})
export class InquiriesPage {
  private readonly api = inject(AdminApiService);
  readonly page = signal<PagedResult<InquiryListItem> | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly phone = (value: string | null) => formatEgyptianPhone(value);
  readonly when = (value: string) => formatDateTime(value);
  readonly n = (value: number) => formatNumber(value);
  readonly kindLabel = (kind: string) => inquiryKindLabel(kind);

  private current = 1;

  constructor() {
    this.load(1);
  }

  go(delta: number): void {
    const page = this.page();
    const next = this.current + delta;
    if (!page || next < 1 || next > page.totalPages) return;
    this.load(next);
  }

  load(page: number): void {
    this.current = page;
    this.loading.set(true);
    this.error.set(null);
    this.api.inquiries({ page, pageSize: 25 }).subscribe({
      next: (page) => {
        this.page.set(page);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل الطلبات.');
      },
    });
  }
}
