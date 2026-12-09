import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService, SiteApiService } from '@marseilia/data-access';
import {
  AdminPropertyListItem,
  LISTING_TYPE_LABELS,
  PagedResult,
  PROPERTY_STATUS_LABELS,
} from '@marseilia/models';
import { formatDate, formatNumber, formatPrice, formatPriceShort } from '@marseilia/util';
import { PageHeaderComponent, PageHeaderNoteDirective } from '@marseilia/ui';
import { AuthStore } from '../../core/auth.store';

/**
 * The properties table: the screen the office actually lives in.
 *
 * Every row can be edited, given photos, published, withdrawn and archived from here.
 * The two actions that change what the public sees (publish, withdraw) are gated on
 * properties.publish, because the API refuses them without it and a button that always
 * fails is worse than no button.
 */
@Component({
  selector: 'marseilia-properties-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeaderComponent, PageHeaderNoteDirective],
  template: `
    <section class="space-y-4">
      <marseilia-page-header title="العقارات">
        <span pageHeaderNote>
          @if (page(); as p) {
            <bdi class="numeric">{{ n(p.totalCount) }}</bdi> عقار في القائمة، والصورة الأولى هي اللي
            بتظهر في الكارت.
          } @else {
            كل عقار بكود مرجعي وحالة وصور.
          }
        </span>
        @if (canWrite()) {
          <a routerLink="/properties/new" class="btn-primary">أضف عقار</a>
        }
      </marseilia-page-header>

      @if (notice()) {
        <p class="card border-s-4 border-s-success-600 p-3 text-sm text-ink-800">{{ notice() }}</p>
      }
      @if (error()) {
        <div
          class="card flex flex-wrap items-center justify-between gap-3 border-s-4 border-s-danger-700 p-3"
        >
          <p class="text-sm text-danger-700">{{ error() }}</p>
          <button type="button" class="btn-secondary" (click)="load()">جرّب تاني</button>
        </div>
      }

      <div class="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label class="label" for="q">بحث</label>
          <input
            id="q"
            class="field"
            type="search"
            placeholder="كود، عنوان، وصف"
            [value]="query()"
            (input)="onQuery($event)"
          />
        </div>
        <div>
          <label class="label" for="status">الحالة</label>
          <select id="status" class="field" [value]="status()" (change)="onStatus($event)">
            <option value="">كل الحالات</option>
            @for (entry of statusEntries; track entry[0]) {
              <option [value]="entry[0]">{{ entry[1] }}</option>
            }
          </select>
        </div>
        <div>
          <label class="label" for="listingType">العرض</label>
          <select
            id="listingType"
            class="field"
            [value]="listingType()"
            (change)="onListingType($event)"
          >
            <option value="">بيع وإيجار</option>
            @for (entry of listingEntries; track entry[0]) {
              <option [value]="entry[0]">{{ entry[1] }}</option>
            }
          </select>
        </div>
        <div>
          <label class="label" for="sort">الترتيب</label>
          <select id="sort" class="field" [value]="sort()" (change)="onSort($event)">
            <option value="updated">آخر تعديل</option>
            <option value="newest">الأحدث</option>
            <option value="price_desc">السعر من الأعلى</option>
            <option value="price_asc">السعر من الأقل</option>
            <option value="reference">الكود المرجعي</option>
          </select>
        </div>
      </div>

      @if (loading() && !page()) {
        <div class="card space-y-2 p-4">
          @for (row of skeleton; track row) {
            <div class="h-10 animate-pulse rounded-sm bg-ink-100"></div>
          }
        </div>
      } @else if (items().length === 0) {
        <div class="card p-8 text-center">
          <p class="font-display text-lg font-bold text-ink-900">
            {{ hasFilters() ? 'مفيش عقارات مطابقة للفلاتر دي' : 'مفيش عقارات في القائمة لسه' }}
          </p>
          <p class="mt-1 text-sm text-ink-600">
            {{
              hasFilters()
                ? 'جرّب تمسح الفلاتر أو تغيّر كلمة البحث.'
                : 'ابدأ بعقار واحد: الأساسيات، الموقع، السعر، وبعدها الصور.'
            }}
          </p>
          <div class="mt-4 flex flex-wrap justify-center gap-2">
            @if (hasFilters()) {
              <button type="button" class="btn-secondary" (click)="clearFilters()">
                امسح الفلاتر
              </button>
            }
            @if (canWrite()) {
              <a routerLink="/properties/new" class="btn-primary">أضف عقار</a>
            }
          </div>
        </div>
      } @else {
        <div class="card hidden overflow-x-auto md:block">
          <table class="table-dense w-full min-w-[68rem]">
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
              @for (item of items(); track item.id) {
                <tr [class.opacity-60]="busyId() === item.id">
                  <td>
                    @if (item.primaryImageUrl) {
                      <img
                        [src]="item.primaryImageUrl"
                        [alt]="item.titleAr"
                        loading="lazy"
                        class="size-10 rounded-sm object-cover ring-1 ring-line"
                      />
                    } @else {
                      <span
                        class="inline-block size-10 rounded-sm bg-ink-100"
                        aria-hidden="true"
                      ></span>
                    }
                  </td>
                  <td class="font-mono text-xs" dir="ltr">{{ item.referenceCode }}</td>
                  <td class="max-w-64">
                    <span class="block truncate font-medium text-ink-900">{{ item.titleAr }}</span>
                    <span class="block truncate text-xs text-ink-500">{{
                      item.locationNameAr ?? 'بدون منطقة'
                    }}</span>
                  </td>
                  <td class="text-xs">
                    {{ typeLabel(item.propertyTypeCode) }} · {{ listingLabel(item.listingType) }}
                  </td>
                  <td>
                    <span class="badge" [class]="statusClass(item.status)">{{
                      statusLabel(item.status)
                    }}</span>
                  </td>
                  <td class="whitespace-nowrap">
                    <bdi class="numeric">{{ price(item) }}</bdi>
                  </td>
                  <td class="whitespace-nowrap">
                    <bdi class="numeric">{{ media(item.mediaCount) }}</bdi>
                  </td>
                  <td class="text-xs">{{ item.assignedAgentName ?? 'غير مسند' }}</td>
                  <td class="whitespace-nowrap text-xs text-ink-500">
                    {{ updated(item.updatedAtUtc) }}
                  </td>
                  <td class="whitespace-nowrap">
                    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
                      @if (canWrite()) {
                        <a
                          [routerLink]="['/properties', item.id, 'edit']"
                          class="text-xs font-semibold text-brand-800 hover:underline"
                          >تعديل</a
                        >
                        <a
                          [routerLink]="['/properties', item.id, 'media']"
                          class="text-xs font-semibold text-brand-800 hover:underline"
                          >الصور</a
                        >
                      }
                      <a
                        [routerLink]="['/properties', item.id, 'price-history']"
                        class="text-xs font-semibold text-brand-800 hover:underline"
                        >الأسعار</a
                      >
                      @if (
                        canPublish() &&
                        item.status !== 'available' &&
                        item.status !== 'sold' &&
                        item.status !== 'rented'
                      ) {
                        <button
                          type="button"
                          class="text-xs font-semibold text-success-600 hover:underline"
                          [disabled]="busyId() === item.id"
                          (click)="publish(item)"
                        >
                          نشر
                        </button>
                      }
                      @if (
                        canPublish() && (item.status === 'available' || item.status === 'reserved')
                      ) {
                        <button
                          type="button"
                          class="text-xs font-semibold text-warning-700 hover:underline"
                          [disabled]="busyId() === item.id"
                          (click)="withdraw(item)"
                        >
                          سحب
                        </button>
                      }
                      @if (canWrite()) {
                        <button
                          type="button"
                          class="text-xs font-semibold text-danger-700 hover:underline"
                          [disabled]="busyId() === item.id"
                          (click)="archive(item)"
                        >
                          أرشفة
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <ul class="space-y-3 md:hidden">
          @for (item of items(); track item.id) {
            <li class="card p-3" [class.opacity-60]="busyId() === item.id">
              <div class="flex gap-3">
                @if (item.primaryImageUrl) {
                  <img
                    [src]="item.primaryImageUrl"
                    [alt]="item.titleAr"
                    loading="lazy"
                    class="size-16 shrink-0 rounded-sm object-cover ring-1 ring-line"
                  />
                } @else {
                  <span class="size-16 shrink-0 rounded-sm bg-ink-100" aria-hidden="true"></span>
                }
                <div class="min-w-0 flex-1">
                  <p class="truncate font-semibold text-ink-900">{{ item.titleAr }}</p>
                  <p class="text-xs text-ink-500">
                    <bdi class="numeric" dir="ltr">{{ item.referenceCode }}</bdi> ·
                    {{ item.locationNameAr ?? 'بدون منطقة' }}
                  </p>
                  <div class="mt-1 flex flex-wrap items-center gap-2">
                    <span class="badge" [class]="statusClass(item.status)">{{
                      statusLabel(item.status)
                    }}</span>
                    <bdi class="numeric whitespace-nowrap text-sm text-ink-800">{{
                      priceShort(item)
                    }}</bdi>
                  </div>
                </div>
              </div>
              <div class="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-2">
                @if (canWrite()) {
                  <a
                    [routerLink]="['/properties', item.id, 'edit']"
                    class="text-xs font-semibold text-brand-800"
                    >تعديل</a
                  >
                  <a
                    [routerLink]="['/properties', item.id, 'media']"
                    class="text-xs font-semibold text-brand-800"
                    >الصور ({{ n(item.mediaCount) }})</a
                  >
                }
                <a
                  [routerLink]="['/properties', item.id, 'price-history']"
                  class="text-xs font-semibold text-brand-800"
                  >الأسعار</a
                >
                @if (
                  canPublish() &&
                  item.status !== 'available' &&
                  item.status !== 'sold' &&
                  item.status !== 'rented'
                ) {
                  <button
                    type="button"
                    class="text-xs font-semibold text-success-600"
                    [disabled]="busyId() === item.id"
                    (click)="publish(item)"
                  >
                    نشر
                  </button>
                }
                @if (canPublish() && (item.status === 'available' || item.status === 'reserved')) {
                  <button
                    type="button"
                    class="text-xs font-semibold text-warning-700"
                    [disabled]="busyId() === item.id"
                    (click)="withdraw(item)"
                  >
                    سحب
                  </button>
                }
                @if (canWrite()) {
                  <button
                    type="button"
                    class="text-xs font-semibold text-danger-700"
                    [disabled]="busyId() === item.id"
                    (click)="archive(item)"
                  >
                    أرشفة
                  </button>
                }
              </div>
            </li>
          }
        </ul>

        @if ((page()?.totalPages ?? 0) > 1) {
          <nav class="flex flex-wrap items-center justify-center gap-2" aria-label="ترقيم الصفحات">
            <button
              type="button"
              class="btn-secondary"
              [disabled]="page()!.page <= 1 || loading()"
              (click)="goTo(page()!.page - 1)"
            >
              السابق
            </button>
            <span class="text-sm text-ink-700">
              صفحة <bdi class="numeric">{{ n(page()!.page) }}</bdi> من
              <bdi class="numeric">{{ n(page()!.totalPages) }}</bdi>
            </span>
            <button
              type="button"
              class="btn-secondary"
              [disabled]="page()!.page >= page()!.totalPages || loading()"
              (click)="goTo(page()!.page + 1)"
            >
              التالي
            </button>
          </nav>
        }
      }
    </section>
  `,
})
export class PropertiesListPage {
  private readonly api = inject(AdminApiService);
  private readonly site = inject(SiteApiService);
  private readonly store = inject(AuthStore);
  /** Code to Arabic label, from the same reference data the public site uses. */
  private readonly typeNames = signal<Record<string, string>>({});

  readonly page = signal<PagedResult<AdminPropertyListItem> | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);

  readonly query = signal('');
  readonly status = signal('');
  readonly listingType = signal('');
  readonly sort = signal('updated');
  private currentPage = 1;

  readonly items = computed(() => this.page()?.items ?? []);
  readonly hasFilters = computed(() => !!this.query() || !!this.status() || !!this.listingType());
  readonly canWrite = computed(() => this.store.can('properties.write'));
  readonly canPublish = computed(() => this.store.can('properties.publish'));

  readonly statusEntries = Object.entries(PROPERTY_STATUS_LABELS);
  readonly listingEntries = Object.entries(LISTING_TYPE_LABELS);
  readonly skeleton = [1, 2, 3, 4, 5];

  readonly n = (value: number) => formatNumber(value);
  readonly updated = (value: string) => formatDate(value);
  readonly price = (item: AdminPropertyListItem) =>
    formatPrice(item.price, 'EGP', item.priceOnRequest);
  readonly statusLabel = (code: string) => PROPERTY_STATUS_LABELS[code] ?? code;
  readonly listingLabel = (code: string) => LISTING_TYPE_LABELS[code] ?? code;
  readonly typeLabel = (code: string) => this.typeNames()[code] ?? code.replace(/_/g, ' ');
  readonly media = (count: number) => (count === 0 ? '—' : formatNumber(count));
  readonly priceShort = (item: AdminPropertyListItem) =>
    formatPriceShort(item.priceOnRequest ? null : item.price);

  readonly statusClass = (code: string) => {
    switch (code) {
      case 'available':
        return 'bg-success-50 text-success-600';
      case 'reserved':
        return 'bg-warning-50 text-warning-700';
      case 'sold':
      case 'rented':
        return 'bg-brand-100 text-brand-900';
      case 'withdrawn':
        return 'bg-danger-50 text-danger-700';
      default:
        return 'bg-ink-100 text-ink-700';
    }
  };

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();

    // A property type is a database row, not an enum in the client: ask for the labels
    // instead of hard-coding a list that drifts the first time the office adds a type.
    this.site.referenceData().subscribe({
      next: (data) =>
        this.typeNames.set(
          Object.fromEntries(data.propertyTypes.map((type) => [type.code, type.labelAr])),
        ),
      error: () => this.typeNames.set({}),
    });
  }

  onQuery(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.query.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.currentPage = 1;
      this.load();
    }, 300);
  }

  onStatus(event: Event): void {
    this.status.set((event.target as HTMLSelectElement).value);
    this.currentPage = 1;
    this.load();
  }

  onListingType(event: Event): void {
    this.listingType.set((event.target as HTMLSelectElement).value);
    this.currentPage = 1;
    this.load();
  }

  onSort(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value);
    this.currentPage = 1;
    this.load();
  }

  goTo(page: number): void {
    this.currentPage = page;
    this.load();
  }

  clearFilters(): void {
    this.query.set('');
    this.status.set('');
    this.listingType.set('');
    this.currentPage = 1;
    this.load();
  }

  publish(item: AdminPropertyListItem): void {
    if (!confirm(`ننشر "${item.titleAr}" على الموقع؟`)) return;
    this.run(
      item.id,
      () => this.api.changePropertyStatus(item.id, { status: 'available', note: 'نشر من اللوحة' }),
      'العقار اتنشر على الموقع.',
    );
  }

  withdraw(item: AdminPropertyListItem): void {
    if (!confirm(`نسحب "${item.titleAr}" من الموقع؟ هيفضل في اللوحة بكل بياناته.`)) return;
    this.run(
      item.id,
      () => this.api.changePropertyStatus(item.id, { status: 'withdrawn', note: 'سحب من اللوحة' }),
      'العقار اتسحب من الموقع.',
    );
  }

  archive(item: AdminPropertyListItem): void {
    if (
      !confirm(
        `نأرشف "${item.titleAr}"؟ هيختفي من اللوحة والموقع، وتاريخه بيفضل محفوظ في الداتابيز.`,
      )
    ) {
      return;
    }
    this.run(item.id, () => this.api.archiveProperty(item.id), 'العقار اتأرشف.');
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api
      .listProperties({
        q: this.query() || null,
        status: this.status() || null,
        listingType: this.listingType() || null,
        sort: this.sort(),
        page: this.currentPage,
        pageSize: 25,
      })
      .subscribe({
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

  private run(
    id: number,
    work: () => {
      subscribe: (handlers: { next: () => void; error: (e: { message?: string }) => void }) => void;
    },
    success: string,
  ): void {
    this.busyId.set(id);
    this.error.set(null);
    this.notice.set(null);
    work().subscribe({
      next: () => {
        this.busyId.set(null);
        this.notice.set(success);
        this.load();
      },
      error: (error: { message?: string }) => {
        this.busyId.set(null);
        this.error.set(error.message ?? 'الإجراء ما تمّش. جرّب تاني.');
      },
    });
  }
}
