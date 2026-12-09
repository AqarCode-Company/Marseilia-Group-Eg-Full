import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { PropertiesApiService } from '@marseilia/data-access';
import { EMPTY_FILTERS, ListingType, PagedResult, PropertyFilters, PropertySummary } from '@marseilia/models';
import { DropdownComponent, EmptyStateComponent, PropertyCardComponent, SkeletonComponent } from '@marseilia/ui';
import { I18nService } from '@marseilia/content';
import { SeoService } from '../../shared/seo.service';

const EMPTY_PAGE: PagedResult<PropertySummary> = { items: [], page: 1, pageSize: 12, totalCount: 0, totalPages: 0 };

@Component({
  selector: 'marseilia-properties',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PropertyCardComponent, EmptyStateComponent, SkeletonComponent, DropdownComponent],
  template: `
    <section class="container-page py-10">
      <h1 class="font-display text-3xl font-bold text-ink-900">{{ i18n.t('العقارات المتاحة') }}</h1>
      <p class="mt-1 text-sm text-ink-600">{{ i18n.t('الفلاتر بتتحفظ في اللينك، فتقدر تبعته لحد زي ما هو.') }}</p>

      <div class="mt-8 grid gap-8 lg:grid-cols-[18rem_1fr]">
        <aside class="card h-fit space-y-5 p-5" [attr.aria-label]="i18n.t('الفلاتر')">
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
            <input id="q" class="field" [value]="filters().q ?? ''" (change)="setQuery($event)" [placeholder]="i18n.t('شارع، نوع، وصف')" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label" for="priceMin">{{ i18n.t('أقل سعر') }}</label>
              <input id="priceMin" class="field" type="number" inputmode="numeric" (change)="setNumber('priceMin', $event)" />
            </div>
            <div>
              <label class="label" for="priceMax">{{ i18n.t('أعلى سعر') }}</label>
              <input id="priceMax" class="field" type="number" inputmode="numeric" (change)="setNumber('priceMax', $event)" />
            </div>
          </div>

          <div>
            <label class="label" for="bedrooms">{{ i18n.t('أقل عدد غرف') }}</label>
            <select id="bedrooms" class="field" (change)="setNumber('bedroomsMin', $event)">
              <option value="">{{ i18n.t('أي عدد') }}</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select>
          </div>

          <button type="button" class="btn-ghost w-full" (click)="reset()">{{ i18n.t('امسح الفلاتر') }}</button>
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
              <nav class="flex items-center justify-center gap-2" [attr.aria-label]="i18n.t('ترقيم الصفحات')">
                <button
                  type="button"
                  class="btn-secondary"
                  [disabled]="page()!.page <= 1"
                  (click)="goToPage(page()!.page - 1)"
                >
                  {{ i18n.t('السابق') }}
                </button>
                <span class="text-sm text-ink-700">
                  {{ i18n.t('صفحة') }} <bdi class="numeric">{{ page()!.page }}</bdi> {{ i18n.t('من') }}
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
              <a routerLink="/request-property" class="btn-primary">{{ i18n.t('سيب طلبك وهنكلمك') }}</a>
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
  readonly page = signal<PagedResult<PropertySummary> | undefined>(undefined);

  readonly resultLabel = computed(() => `${this.page()?.totalCount ?? 0} ${this.i18n.t('عقار')}`);

  constructor() {
    inject(SeoService).set({
      title: this.i18n.t('العقارات المتاحة'),
      description: this.i18n.t('ابحث في العقارات المتاحة بالسعر والمساحة وعدد الغرف.'),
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
    { value: 'newest', label: this.i18n.t('الأحدث') },
    { value: 'price_asc', label: this.i18n.t('السعر من الأقل') },
    { value: 'price_desc', label: this.i18n.t('السعر من الأعلى') },
    { value: 'area_desc', label: this.i18n.t('المساحة الأكبر') },
  ];

  readonly sortLabel = () => this.sortOptions.find((o) => o.value === this.filters().sort)?.label ?? this.i18n.t('الأحدث');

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
