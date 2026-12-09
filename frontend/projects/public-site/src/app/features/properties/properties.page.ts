import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { PropertiesApiService } from '@marseilia/data-access';
import { EMPTY_FILTERS, ListingType, PagedResult, PropertyFilters, PropertySummary } from '@marseilia/models';
import { DropdownComponent, EmptyStateComponent, PropertyCardComponent, SkeletonComponent } from '@marseilia/ui';
import { SeoService } from '../../shared/seo.service';

const EMPTY_PAGE: PagedResult<PropertySummary> = { items: [], page: 1, pageSize: 12, totalCount: 0, totalPages: 0 };

@Component({
  selector: 'marseilia-properties',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PropertyCardComponent, EmptyStateComponent, SkeletonComponent, DropdownComponent],
  template: `
    <section class="container-page py-10">
      <h1 class="font-display text-3xl font-bold text-ink-900">العقارات المتاحة</h1>
      <p class="mt-1 text-sm text-ink-600">الفلاتر بتتحفظ في اللينك، فتقدر تبعته لحد زي ما هو.</p>

      <div class="mt-8 grid gap-8 lg:grid-cols-[18rem_1fr]">
        <aside class="card h-fit space-y-5 p-5" aria-label="الفلاتر">
          <fieldset>
            <legend class="label">النوع</legend>
            <div class="flex gap-2">
              @for (option of listingOptions; track option.value) {
                <button
                  type="button"
                  class="chip"
                  [class.chip-active]="filters().listingType === option.value"
                  (click)="setListingType(option.value)"
                >
                  {{ option.label }}
                </button>
              }
            </div>
          </fieldset>

          <div>
            <label class="label" for="q">كلمة بحث</label>
            <input id="q" class="field" [value]="filters().q ?? ''" (change)="setQuery($event)" placeholder="شارع، نوع، وصف" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label" for="priceMin">أقل سعر</label>
              <input id="priceMin" class="field" type="number" inputmode="numeric" (change)="setNumber('priceMin', $event)" />
            </div>
            <div>
              <label class="label" for="priceMax">أعلى سعر</label>
              <input id="priceMax" class="field" type="number" inputmode="numeric" (change)="setNumber('priceMax', $event)" />
            </div>
          </div>

          <div>
            <label class="label" for="bedrooms">أقل عدد غرف</label>
            <select id="bedrooms" class="field" (change)="setNumber('bedroomsMin', $event)">
              <option value="">أي عدد</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select>
          </div>

          <button type="button" class="btn-ghost w-full" (click)="reset()">امسح الفلاتر</button>
        </aside>

        <div class="space-y-6">
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm text-ink-600">
              @if (page() === undefined) {
                بنجيب النتائج...
              } @else {
                <bdi class="numeric">{{ page()!.totalCount }}</bdi> عقار
              }
            </p>
            <div class="flex items-center gap-2 text-sm text-ink-600">
              <span>الترتيب</span>
              <app-dropdown [label]="sortLabel()">
                @for (option of sortOptions; track option.value) {
                  <button
                    type="button"
                    class="dropdown-item"
                    [class.is-active]="filters().sort === option.value"
                    (click)="setSort(option.value)"
                  >
                    {{ option.label }}
                  </button>
                }
              </app-dropdown>
            </div>
          </div>

          @if (page() === undefined) {
            <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              @for (i of [1, 2, 3, 4, 5, 6]; track i) {
                <marseilia-skeleton height="18rem" />
              }
            </div>
          } @else if (page()!.items.length) {
            <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              @for (item of page()!.items; track item.id) {
                <marseilia-property-card [property]="item" />
              }
            </div>

            @if (page()!.totalPages > 1) {
              <nav class="flex items-center justify-center gap-2" aria-label="ترقيم الصفحات">
                <button
                  type="button"
                  class="btn-secondary"
                  [disabled]="page()!.page <= 1"
                  (click)="goToPage(page()!.page - 1)"
                >
                  السابق
                </button>
                <span class="text-sm text-ink-700">
                  صفحة <bdi class="numeric">{{ page()!.page }}</bdi> من
                  <bdi class="numeric">{{ page()!.totalPages }}</bdi>
                </span>
                <button
                  type="button"
                  class="btn-secondary"
                  [disabled]="page()!.page >= page()!.totalPages"
                  (click)="goToPage(page()!.page + 1)"
                >
                  التالي
                </button>
              </nav>
            }
          } @else {
            <marseilia-empty-state title="مفيش نتائج بالفلاتر دي">
              <a routerLink="/request-property" class="btn-primary">سيب طلبك وهنكلمك</a>
            </marseilia-empty-state>
          }
        </div>
      </div>
    </section>
  `,
})
export class PropertiesPage {
  private readonly api = inject(PropertiesApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly listingOptions: { value: ListingType | null; label: string }[] = [
    { value: null, label: 'الكل' },
    { value: 'sale', label: 'للبيع' },
    { value: 'rent', label: 'للإيجار' },
  ];

  readonly filters = signal<PropertyFilters>({ ...EMPTY_FILTERS });
  readonly page = signal<PagedResult<PropertySummary> | undefined>(undefined);

  readonly resultLabel = computed(() => `${this.page()?.totalCount ?? 0} عقار`);

  constructor() {
    inject(SeoService).set({
      title: 'العقارات المتاحة',
      description: 'ابحث في العقارات المتاحة بالسعر والمساحة وعدد الغرف.',
      canonicalPath: '/properties',
    });

    const params = this.route.snapshot.queryParamMap;
    this.filters.set({
      ...EMPTY_FILTERS,
      listingType: (params.get('listingType') as ListingType | null) ?? null,
      q: params.get('q'),
      page: Number(params.get('page') ?? 1) || 1,
    });
    this.load();
  }

  setListingType(value: ListingType | null): void {
    this.filters.update((f) => ({ ...f, listingType: value, page: 1 }));
    this.load();
  }

  setQuery(event: Event): void {
    this.filters.update((f) => ({ ...f, q: (event.target as HTMLInputElement).value, page: 1 }));
    this.load();
  }

  setNumber(key: 'priceMin' | 'priceMax' | 'bedroomsMin', event: Event): void {
    const raw = (event.target as HTMLInputElement | HTMLSelectElement).value;
    const value = raw ? Number(raw) : null;
    this.filters.update((f) => ({ ...f, [key]: Number.isFinite(value) ? value : null, page: 1 }));
    this.load();
  }

  readonly sortOptions: { value: PropertyFilters['sort']; label: string }[] = [
    { value: 'newest', label: 'الأحدث' },
    { value: 'price_asc', label: 'السعر من الأقل' },
    { value: 'price_desc', label: 'السعر من الأعلى' },
    { value: 'area_desc', label: 'المساحة الأكبر' },
  ];

  readonly sortLabel = () => this.sortOptions.find((o) => o.value === this.filters().sort)?.label ?? 'الأحدث';

  setSort(sort: PropertyFilters['sort']): void {
    this.filters.update((f) => ({ ...f, sort, page: 1 }));
    this.load();
  }

  goToPage(page: number): void {
    this.filters.update((f) => ({ ...f, page }));
    this.load();
  }

  reset(): void {
    this.filters.set({ ...EMPTY_FILTERS });
    this.load();
  }

  private load(): void {
    const filters = this.filters();
    void this.router.navigate([], {
      queryParams: {
        listingType: filters.listingType ?? null,
        q: filters.q ?? null,
        page: filters.page && filters.page > 1 ? filters.page : null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
    this.page.set(undefined);
    this.api
      .search(filters)
      .pipe(
        tap((result) => this.page.set(result)),
        catchError(() => {
          this.page.set(EMPTY_PAGE);
          return of(EMPTY_PAGE);
        }),
      )
      .subscribe();
  }
}
