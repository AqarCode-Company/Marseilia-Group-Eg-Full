import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { InquiryListItem, PagedResult, inquiryKindLabel } from '@marseilia/models';
import { formatDateTime, formatEgyptianPhone, formatNumber } from '@marseilia/util';

@Component({
  selector: 'marseilia-inquiries',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">الطلبات الواردة</h1>
          <p class="text-sm text-ink-600">
            كل طلب برقم مرجعي، والموافقة على التواصل مسجلة بتاريخها.
          </p>
        </div>
        <a routerLink="/crm" class="btn-secondary">العملاء</a>
      </header>

      @if (error()) {
        <p class="card p-4 text-sm text-danger-700">{{ error() }}</p>
      }

      <div class="card hidden overflow-x-auto lg:block">
        <table class="table-dense w-full">
          <thead class="bg-ink-50 text-ink-600">
            <tr>
              <th scope="col">المرجع</th>
              <th scope="col">النوع</th>
              <th scope="col">الاسم</th>
              <th scope="col">الموبايل</th>
              <th scope="col">العقار</th>
              <th scope="col">الرسالة</th>
              <th scope="col">موافقة</th>
              <th scope="col">التاريخ</th>
              <th scope="col">العميل</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="9" class="py-8 text-center text-sm text-ink-500">بنجيب الطلبات...</td>
              </tr>
            } @else if ((page()?.items?.length ?? 0) === 0) {
              <tr>
                <td colspan="9" class="py-8 text-center text-sm text-ink-500">
                  مفيش طلبات واردة لسه.
                </td>
              </tr>
            } @else {
              @for (item of page()?.items ?? []; track item.id) {
                <tr>
                  <td class="font-mono text-xs" dir="ltr">{{ item.publicReference }}</td>
                  <td>{{ kindLabel(item.kind) }}</td>
                  <td>{{ item.fullName ?? '-' }}</td>
                  <td>
                    <bdi class="numeric" dir="ltr">{{ phone(item.phone) }}</bdi>
                  </td>
                  <td class="font-mono text-xs" dir="ltr">{{ item.propertyReference ?? '-' }}</td>
                  <td class="max-w-64 truncate text-xs text-ink-600" [title]="item.message ?? ''">
                    {{ item.message ?? '-' }}
                  </td>
                  <td>{{ item.consentRecorded ? 'نعم' : 'لا' }}</td>
                  <td class="text-xs text-ink-500">{{ when(item.createdAtUtc) }}</td>
                  <td>
                    @if (item.leadId) {
                      <a
                        [routerLink]="['/crm', item.leadId]"
                        class="text-xs font-semibold text-brand-800 hover:underline"
                        >فتح</a
                      >
                    } @else {
                      <span class="text-xs text-ink-500">لم يتحول</span>
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <!-- Nine columns do not fit a phone, and the way into the lead sat at the far end of the
           scroll. The same rows are cards below a laptop, with every field on the card. -->
      <ul class="space-y-2 lg:hidden">
        @if (loading()) {
          <li class="card p-4 text-center text-sm text-ink-500">بنجيب الطلبات...</li>
        } @else if ((page()?.items?.length ?? 0) === 0) {
          <li class="card p-4 text-center text-sm text-ink-500">مفيش طلبات واردة لسه.</li>
        } @else {
          @for (item of page()?.items ?? []; track item.id) {
            <li class="card space-y-2 p-3">
              <div class="flex items-start justify-between gap-2">
                <p class="text-sm font-medium text-ink-900">{{ item.fullName ?? '-' }}</p>
                <span class="font-mono text-xs text-ink-600" dir="ltr">{{ item.publicReference }}</span>
              </div>
              <p class="text-xs text-ink-600">
                {{ kindLabel(item.kind) }} · <bdi class="numeric" dir="ltr">{{ phone(item.phone) }}</bdi>
              </p>
              @if (item.propertyReference) {
                <p class="font-mono text-xs text-ink-600" dir="ltr">{{ item.propertyReference }}</p>
              }
              @if (item.message) {
                <p class="text-xs text-ink-600">{{ item.message }}</p>
              }
              <p class="text-xs text-ink-500">
                {{ when(item.createdAtUtc) }} · الموافقة: {{ item.consentRecorded ? 'نعم' : 'لا' }}
              </p>
              <div class="flex flex-wrap items-center gap-2">
                @if (item.leadId) {
                  <a class="btn-secondary min-h-8 px-2 text-xs" [routerLink]="['/crm', item.leadId]">فتح العميل</a>
                } @else {
                  <span class="text-xs text-ink-500">لم يتحول لعميل</span>
                }
              </div>
            </li>
          }
        }
      </ul>

      @if ((page()?.totalCount ?? 0) > 0) {
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs text-ink-500">
            صفحة <bdi class="numeric">{{ n(page()?.page ?? 1) }}</bdi> من
            <bdi class="numeric">{{ n(page()?.totalPages ?? 1) }}</bdi> ·
            <bdi class="numeric">{{ n(page()?.totalCount ?? 0) }}</bdi> طلب
          </p>
          <div class="flex gap-2">
            <button
              type="button"
              class="btn-secondary"
              [disabled]="(page()?.page ?? 1) <= 1 || loading()"
              (click)="go(-1)"
            >
              السابق
            </button>
            <button
              type="button"
              class="btn-secondary"
              [disabled]="(page()?.page ?? 1) >= (page()?.totalPages ?? 1) || loading()"
              (click)="go(1)"
            >
              التالي
            </button>
          </div>
        </div>
      }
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
