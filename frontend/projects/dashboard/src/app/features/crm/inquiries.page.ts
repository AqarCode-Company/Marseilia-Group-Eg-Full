import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { InquiryListItem, PagedResult } from '@marseilia/models';
import { formatDateTime, formatEgyptianPhone } from '@marseilia/util';

@Component({
  selector: 'marseilia-inquiries',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">الطلبات الواردة</h1>
          <p class="text-sm text-ink-600">كل طلب برقم مرجعي، والموافقة على التواصل مسجلة بتاريخها.</p>
        </div>
        <a routerLink="/crm" class="btn-secondary">العملاء</a>
      </header>

      @if (error()) {
        <p class="card p-4 text-sm text-danger-700">{{ error() }}</p>
      }

      <div class="card overflow-x-auto">
        <table class="table-dense w-full">
          <thead class="bg-ink-50 text-ink-600">
            <tr>
              <th scope="col">المرجع</th>
              <th scope="col">النوع</th>
              <th scope="col">الاسم</th>
              <th scope="col">الموبايل</th>
              <th scope="col">العقار</th>
              <th scope="col">موافقة</th>
              <th scope="col">التاريخ</th>
              <th scope="col">العميل</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="8" class="py-8 text-center text-sm text-ink-500">بنجيب الطلبات...</td></tr>
            } @else if ((page()?.items?.length ?? 0) === 0) {
              <tr><td colspan="8" class="py-8 text-center text-sm text-ink-500">مفيش طلبات واردة لسه.</td></tr>
            } @else {
              @for (item of page()?.items ?? []; track item.id) {
                <tr>
                  <td class="font-mono text-xs" dir="ltr">{{ item.publicReference }}</td>
                  <td>{{ item.kind }}</td>
                  <td>{{ item.fullName ?? '-' }}</td>
                  <td><bdi class="numeric" dir="ltr">{{ phone(item.phone) }}</bdi></td>
                  <td class="font-mono text-xs" dir="ltr">{{ item.propertyReference ?? '-' }}</td>
                  <td>{{ item.consentRecorded ? 'نعم' : 'لا' }}</td>
                  <td class="text-xs text-ink-500">{{ when(item.createdAtUtc) }}</td>
                  <td>
                    @if (item.leadId) {
                      <a [routerLink]="['/crm', item.leadId]" class="text-xs font-semibold text-brand-800 hover:underline">فتح</a>
                    } @else {
                      <span class="text-xs text-ink-400">لم يتحول</span>
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class InquiriesPage {
  private readonly api = inject(AdminApiService);
  readonly page = signal<PagedResult<InquiryListItem> | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly phone = (value: string | null) => formatEgyptianPhone(value);
  readonly when = (value: string) => formatDateTime(value);

  constructor() {
    this.api.inquiries({ page: 1, pageSize: 25 }).subscribe({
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
