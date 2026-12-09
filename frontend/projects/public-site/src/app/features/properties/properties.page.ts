import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { PropertiesApiService } from '@marseilia/data-access';
import {
  EMPTY_FILTERS,
  ListingType,
  PagedResult,
  PropertyFilters,
  PropertySummary,
} from '@marseilia/models';
import {
  DropdownComponent,
  EmptyStateComponent,
  PropertyCardComponent,
  SkeletonComponent,
} from '@marseilia/ui';
import { I18nService } from '@marseilia/content';
import { SeoService } from '../../shared/seo.service';

const EMPTY_PAGE: PagedResult<PropertySummary> = {
  items: [],
  page: 1,
  pageSize: 12,
  totalCount: 0,
  totalPages: 0,
};

@Component({
  selector: 'marseilia-properties',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    PropertyCardComponent,
    EmptyStateComponent,
    SkeletonComponent,
    DropdownComponent,
  ],
  template: `
    <section class="container-page py-10">
      <h1 class="font-display text-3xl font-bold text-ink-900">{{ i18n.t('العقارات المتاحة') }}</h1>
      <p class="mt-1 text-sm text-ink-600">
        {{ i18n.t('الفلاتر بتتحفظ في اللينك، فتقدر تبعته لحد زي ما هو.') }}
      </p>

      <div class="mt-8 grid gap-8 lg:grid-cols-[18rem_1fr]">
        <div class="lg:hidden">
          <button
            type="button"
            class="btn-secondary flex w-full items-center justify-center gap-2"
            [attr.aria-expanded]="filtersOpen()"
            aria-controls="filters-panel"
            (click)="filtersOpen.set(!filtersOpen())"
          >
            <span>{{ i18n.t('الفلاتر') }}</span>
            @if (activeFilterCount()) {
              <span class="chip chip-active"
                ><bdi class="numeric">{{ activeFilterCount() }}</bdi></span
              >
            }
          </button>
        </div>

        <aside
          id="filters-panel"
          class="card h-fit space-y-5 p-5 lg:block"
          [class.hidden]="!filtersOpen()"
          [attr.aria-label]="i18n.t('الفلاتر')"
        >
          <fieldset>
            <legend class="label">{{ i18n.t('النوع') }}</legend>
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
            <label class="label" for="q">{{ i18n.t('كلمة بحث') }}</label>
            <input
              id="q"
              class="field"
              [value]="filters().q ?? ''"
              (change)="setQuery($event)"
              [placeholder]="i18n.t('شارع، نوع، وصف')"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label" for="priceMin">{{ i18n.t('أقل سعر') }}</label>
              <input
                id="priceMin"
                class="field"
                type="number"
                inputmode="numeric"
                [value]="filters().priceMin ?? ''"
                (change)="setNumber('priceMin', $event)"
              />
            </div>
            <div>
              <label class="label" for="priceMax">{{ i18n.t('أعلى سعر') }}</label>
              <input
                id="priceMax"
                class="field"
                type="number"
                inputmode="numeric"
                [value]="filters().priceMax ?? ''"
                (change)="setNumber('priceMax', $event)"
              />
            </div>
          </div>

          <div>
            <label class="label" for="bedrooms">{{ i18n.t('أقل عدد غرف') }}</label>
            <select id="bedrooms" class="field" (change)="setNumber('bedroomsMin', $event)">
              <option value="">{{ i18n.t('أي عدد') }}</option>
              @for (count of bedroomOptions; track count) {
                <option [value]="count" [selected]="filters().bedroomsMin === count">
                  {{ count }}
                </option>
              }
            </select>
          </div>

          <button type="button" class="btn-ghost w-full" (click)="reset()">
            {{ i18n.t('امسح الفلاتر') }}
          </button>
        </aside>

        <div class="space-y-6">
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm text-ink-600">
              @if (page() === undefined) {
                {{ i18n.t('بنجيب النتائج...') }}
              } @else {
                <bdi class="numeric">{{ page()!.totalCount }}</bdi> {{ i18n.t('عقار') }}
              }
            </p>
            <div class="flex items-center gap-2 text-sm text-ink-600">
              <span>{{ i18n.t('الترتيب') }}</span>
              <marseilia-dropdown [label]="sortLabel()">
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
              </marseilia-dropdown>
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
              <nav
                class="flex items-center justify-center gap-2"
                [attr.aria-label]="i18n.t('ترقيم الصفحات')"
              >
                <button
                  type="button"
                  class="btn-secondary"
                  [disabled]="page()!.page <= 1"
                  (click)="goToPage(page()!.page - 1)"
                >
                  {{ i18n.t('السابق') }}
                </button>
                <span class="text-sm text-ink-700">
                  {{ i18n.t('صفحة') }} <bdi class="numeric">{{ page()!.page }}</bdi>
                  {{ i18n.t('من') }}
                  <bdi class="numeric">{{ page()!.totalPages }}</bdi>
                </span>
                <button
                  type="button"
                  class="btn-secondary"
                  [disabled]="page()!.page >= page()!.totalPages"
                  (click)="goToPage(page()!.page + 1)"
                >
                  {{ i18n.t('التالي') }}
                </button>
              </nav>
            }
          } @else {
            <marseilia-empty-state [title]="i18n.t('مفيش نتائج بالفلاتر دي')">
              <a routerLink="/request-property" class="btn-primary">{{
                i18n.t('سيب طلبك وهنكلمك')
              }}</a>
            </marseilia-empty-state>
          }
        </div>
      </div>
    </section>
  `,
})
export class PropertiesPage {
  readonly i18n = inject(I18nService);
  private readonly api = inject(PropertiesApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly listingOptions: { value: ListingType | null; label: string }[] = [
    { value: null, label: this.i18n.t('الكل') },
    { value: 'sale', label: this.i18n.t('للبيع') },
    { value: 'rent', label: this.i18n.t('للإيجار') },
  ];

  readonly filters = signal<PropertyFilters>({ ...EMPTY_FILTERS });
  /** Below the desktop breakpoint the filter panel is folded behind a button; at lg it is always shown. */
  readonly filtersOpen = signal(false);
  private lastFilters: string | null = null;
  readonly page = signal<PagedResult<PropertySummary> | undefined>(undefined);

  readonly resultLabel = computed(() => `${this.page()?.totalCount ?? 0} ${this.i18n.t('عقار')}`);

  constructor() {
    inject(SeoService).set({
      title: this.i18n.t('العقارات المتاحة'),
      description: this.i18n.t('ابحث في العقارات المتاحة بالسعر والمساحة وعدد الغرف.'),
      canonicalPath: '/properties',
    });

    // The URL is the only place a filter lives. Reading it here is what makes a shared link, a
    // reload and the browser's back button all land on the same list.
    this.route.queryParamMap.subscribe((params) => {
      const next = filtersFromParams(params);
      this.filters.set(next);
      // Compare the filters themselves, not the raw map: a navigation that leaves the filters
      // alone must not refetch.
      const key = JSON.stringify(next);
      if (key === this.lastFilters) return;
      this.lastFilters = key;
      this.fetch(next);
    });
  }

  setListingType(value: ListingType | null): void {
    this.write({ listingType: value ?? null, page: null });
  }

  setQuery(event: Event): void {
    const value = (event.target as HTMLInputElement).value.trim();
    this.write({ q: value || null, page: null });
  }

  setNumber(key: 'priceMin' | 'priceMax' | 'bedroomsMin', event: Event): void {
    const raw = (event.target as HTMLInputElement | HTMLSelectElement).value;
    const value = raw ? Number(raw) : null;
    this.write({ [key]: value !== null && Number.isFinite(value) ? value : null, page: null });
  }

  readonly sortOptions: { value: PropertyFilters['sort']; label: string }[] = [
    { value: 'newest', label: this.i18n.t('الأحدث') },
    { value: 'price_asc', label: this.i18n.t('السعر من الأقل') },
    { value: 'price_desc', label: this.i18n.t('السعر من الأعلى') },
    { value: 'area_desc', label: this.i18n.t('المساحة الأكبر') },
  ];

  readonly bedroomOptions = [1, 2, 3, 4];

  /** How many filters a visitor would have to clear to get back to the whole list. */
  readonly activeFilterCount = computed(() => {
    const f = this.filters();
    return [
      f.listingType !== null,
      !!f.q,
      f.priceMin !== null,
      f.priceMax !== null,
      f.bedroomsMin !== null,
      f.sort !== 'newest',
    ].filter(Boolean).length;
  });

  readonly sortLabel = () =>
    this.sortOptions.find((o) => o.value === this.filters().sort)?.label ?? this.i18n.t('الأحدث');

  setSort(sort: PropertyFilters['sort']): void {
    this.write({ sort: sort === 'newest' ? null : sort, page: null });
  }

  goToPage(page: number): void {
    this.write({ page: page > 1 ? page : null });
  }

  reset(): void {
    this.write({
      listingType: null,
      q: null,
      priceMin: null,
      priceMax: null,
      bedroomsMin: null,
      sort: null,
      page: null,
    });
  }

  /**
   * Pushes the change into the URL. The query-param subscription above is the only thing that
   * fetches, so a change that does not alter the URL does not refetch, and going back refetches
   * the previous filters.
   */
  private write(patch: Record<string, string | number | null | undefined>): void {
    void this.router.navigate([], { queryParams: patch, queryParamsHandling: 'merge' });
  }

  private fetch(filters: PropertyFilters): void {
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

/** Reads the filters a link carries. Anything absent falls back to the empty filter. */
function filtersFromParams(params: ParamMap): PropertyFilters {
  const number = (key: string): number | null => {
    const raw = params.get(key);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  };
  return {
    ...EMPTY_FILTERS,
    listingType: (params.get('listingType') as ListingType | null) ?? null,
    q: params.get('q'),
    priceMin: number('priceMin'),
    priceMax: number('priceMax'),
    bedroomsMin: number('bedroomsMin'),
    sort: (params.get('sort') as PropertyFilters['sort'] | null) ?? 'newest',
    page: Number(params.get('page') ?? 1) || 1,
  };
}
