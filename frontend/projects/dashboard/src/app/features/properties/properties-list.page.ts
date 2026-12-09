import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { AdminPropertyListItem, PagedResult } from '@marseilia/models';
import { AuthStore } from '../../core/auth.store';
import { formatDate, formatPriceShort } from '@marseilia/util';

@Component({
  selector: 'marseilia-properties-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">العقارات</h1>
          <p class="text-sm text-ink-600">كل عقار بكود مرجعي وحالة، والصورة الرئيسية بتظهر هنا.</p>
        </div>
        <a routerLink="/properties/new" class="btn-primary">أضف عقار</a>
      </header>

      <div class="card flex flex-wrap items-end gap-3 p-4">
        <div class="min-w-40 flex-1">
          <label class="label" for="q">بحث</label>
          <input id="q" class="field" placeholder="كود، عنوان، وصف" (change)="onQuery($event)" />
        </div>
        <div>
          <label class="label" for="status">الحالة</label>
          <select id="status" class="field" (change)="onStatus($event)">
            <option value="">الكل</option>
            <option value="draft">مسودة</option>
            <option value="available">متاح</option>
            <option value="reserved">محجوز</option>
            <option value="sold">تم البيع</option>
            <option value="withdrawn">مسحوب</option>
          </select>
        </div>
        <div>
          <label class="label" for="sort">الترتيب</label>
          <select id="sort" class="field" (change)="onSort($event)">
            <option value="updated">آخر تعديل</option>
            <option value="newest">الأحدث</option>
            <option value="price_desc">السعر من الأعلى</option>
            <option value="price_asc">السعر من الأقل</option>
            <option value="reference">الكود</option>
          </select>
        </div>
      </div>

      @if (error()) {
        <p class="card p-4 text-sm text-danger-700">{{ error() }}</p>
      }

      <div class="card overflow-x-auto">
        <table class="table-dense w-full">
          <thead class="bg-ink-50 text-ink-600">
            <tr>
              <th scope="col">صورة</th>
              <th scope="col">الكود</th>
              <th scope="col">العنوان</th>
              <th scope="col">النوع</th>
              <th scope="col">الحالة</th>
              <th scope="col">السعر</th>
              <th scope="col">الصور</th>
              <th scope="col">المسؤول</th>
              <th scope="col">آخر تعديل</th>
              <th scope="col">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="10" class="py-8 text-center text-sm text-ink-500">بنجيب العقارات...</td>
              </tr>
            } @else if (page()?.items?.length === 0) {
              <tr>
                <td colspan="10" class="py-8 text-center text-sm text-ink-500">
                  مفيش عقارات مطابقة. جرّب تمسح الفلاتر.
                </td>
              </tr>
            } @else {
              @for (item of page()?.items ?? []; track item.id) {
                <tr>
                  <td>
                    @if (item.primaryImageUrl) {
                      <img [src]="item.primaryImageUrl" [alt]="item.titleAr" class="size-10 rounded-sm object-cover" />
                    } @else {
                      <span class="text-xs text-ink-400">بدون</span>
                    }
                  </td>
                  <td class="font-mono text-xs" dir="ltr">{{ item.referenceCode }}</td>
                  <td class="max-w-64 truncate">{{ item.titleAr }}</td>
                  <td>{{ item.propertyTypeCode }}</td>
                  <td>
                    <span class="badge" [class]="item.status === 'available' ? 'bg-success-50 text-success-600' : 'bg-ink-100 text-ink-700'">
                      {{ item.status }}
                    </span>
                  </td>
                  <td><bdi class="numeric">{{ item.priceOnRequest ? 'عند الطلب' : formatPrice(item.price) }}</bdi></td>
                  <td><bdi class="numeric">{{ item.mediaCount }}</bdi></td>
                  <td>{{ item.assignedAgentName ?? 'غير مسند' }}</td>
                  <td class="text-xs text-ink-500">{{ updated(item.updatedAtUtc) }}</td>
                  <td class="whitespace-nowrap">
                    <a [routerLink]="['/properties', item.id, 'media']" class="text-xs font-semibold text-brand-800 hover:underline">الصور</a>
                    <a [routerLink]="['/properties', item.id, 'price-history']" class="ms-3 text-xs font-semibold text-brand-800 hover:underline">الأسعار</a>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      @if ((page()?.totalPages ?? 0) > 1) {
        <nav class="flex items-center justify-center gap-2" aria-label="ترقيم الصفحات">
          <button type="button" class="btn-secondary" [disabled]="page()!.page <= 1" (click)="goTo(page()!.page - 1)">السابق</button>
          <span class="text-sm text-ink-700">
            صفحة <bdi class="numeric">{{ page()!.page }}</bdi> من <bdi class="numeric">{{ page()!.totalPages }}</bdi>
            (<bdi class="numeric">{{ page()!.totalCount }}</bdi> عقار)
          </span>
          <button type="button" class="btn-secondary" [disabled]="page()!.page >= page()!.totalPages" (click)="goTo(page()!.page + 1)">التالي</button>
        </nav>
      }
    </section>
  `,
})
export class PropertiesListPage {
  private readonly api = inject(AdminApiService);
  private readonly store = inject(AuthStore);

  readonly page = signal<PagedResult<AdminPropertyListItem> | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  private filters: Record<string, unknown> = { page: 1, pageSize: 25, sort: 'updated' };

  readonly canPublish = () => this.store.can('properties.publish');
  readonly formatPrice = (value: number | null) => formatPriceShort(value);
  readonly updated = (value: string) => formatDate(value);

  constructor() {
    this.load();
  }

  onQuery(event: Event): void {
    this.filters = { ...this.filters, q: (event.target as HTMLInputElement).value || null, page: 1 };
    this.load();
  }

  onStatus(event: Event): void {
    this.filters = { ...this.filters, status: (event.target as HTMLSelectElement).value || null, page: 1 };
    this.load();
  }

  onSort(event: Event): void {
    this.filters = { ...this.filters, sort: (event.target as HTMLSelectElement).value };
    this.load();
  }

  goTo(page: number): void {
    this.filters = { ...this.filters, page };
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listProperties(this.filters).subscribe({
      next: (page) => {
        this.page.set(page);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل العقارات.');
      },
    });
  }
}
