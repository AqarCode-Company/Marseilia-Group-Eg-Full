import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PropertiesApiService } from '@marseilia/data-access';
import { SiteBootstrapStore } from '@marseilia/content';
import { PropertyCardComponent, SkeletonComponent } from '@marseilia/ui';
import { EMPTY_FILTERS, PropertySummary } from '@marseilia/models';
import { formatEgyptianPhone } from '@marseilia/util';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PropertyCardComponent, SkeletonComponent],
  template: `
    <section class="border-b border-ink-100 bg-white">
      <div class="container-page grid gap-10 py-16 lg:grid-cols-2 lg:py-24">
        <div class="space-y-6">
          <p class="chip">المحلة الكبرى · الغربية</p>
          <h1 class="font-display text-4xl font-bold leading-tight text-ink-900 sm:text-5xl">
            عقار تعرفه، بسعر مكتوب، وكود تقدر ترجعله.
          </h1>
          <p class="max-w-prose text-lg text-ink-600">
            شقق وفيلات ومحلات للبيع والإيجار في المحلة الكبرى. كل عقار له كود مرجعي، وكل سعر إما مكتوب أو
            مكتوب إنه عند الطلب، مش رقم تقريبي.
          </p>

          <form class="card flex flex-col gap-3 p-4 sm:flex-row" (submit)="search($event)">
            <label class="sr-only" for="home-q">بتدور على إيه؟</label>
            <input
              id="home-q"
              name="q"
              class="field flex-1"
              placeholder="مثال: شقة ٣ غرف في شارع الإنتاج"
              [value]="query()"
              (input)="onQuery($event)"
            />
            <button type="submit" class="btn-primary">ابحث</button>
          </form>

          <div class="flex flex-wrap gap-3 text-sm">
            <a routerLink="/properties" [queryParams]="{ listingType: 'sale' }" class="chip">عقارات للبيع</a>
            <a routerLink="/properties" [queryParams]="{ listingType: 'rent' }" class="chip">عقارات للإيجار</a>
            <a routerLink="/sell-or-rent" class="chip">اعرض عقارك</a>
          </div>
        </div>

        <div class="card flex flex-col justify-between gap-4 bg-brand-50 p-6">
          <div class="space-y-2">
            <p class="text-sm font-semibold text-brand-800">محتاج تكلم حد؟</p>
            <p class="text-sm text-ink-700">
              المكتب في {{ address() ?? 'المحلة الكبرى' }}. المكالمة أسرع من الفورم لو مستعجل.
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            @if (phone()) {
              <a [href]="'tel:' + phone()" class="btn-secondary">
                <bdi class="numeric">{{ phoneLabel() }}</bdi>
              </a>
            }
            <a routerLink="/request-property" class="btn-primary">اطلب عقار</a>
          </div>
        </div>
      </div>
    </section>

    <section class="container-page py-14">
      <div class="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 class="font-display text-2xl font-bold text-ink-900">أحدث العقارات</h2>
          <p class="text-sm text-ink-600">آخر ما نزل على الموقع.</p>
        </div>
        <a routerLink="/properties" class="text-sm font-semibold text-brand-800 hover:underline">كل العقارات</a>
      </div>

      @if (listings() === undefined) {
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          @for (i of [1, 2, 3]; track i) {
            <marseilia-skeleton height="18rem" />
          }
        </div>
      } @else if (listings()?.items.length) {
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          @for (item of listings()!.items; track item.id) {
            <marseilia-property-card [property]="item" />
          }
        </div>
      } @else {
        <div class="card p-8 text-center text-sm text-ink-600">
          مفيش عقارات منشورة دلوقتي. سيب طلبك وهنكلمك أول ما ينزل المناسب.
        </div>
      }
    </section>
  `,
})
export class HomePage {
  private readonly api = inject(PropertiesApiService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly seo = inject(SeoService);

  readonly query = () => this.currentQuery;
  private currentQuery = '';

  readonly phone = this.store.phone;
  readonly address = this.store.address;
  readonly phoneLabel = () => formatEgyptianPhone(this.phone());

  readonly listings = toSignal(
    this.api.search({ ...EMPTY_FILTERS, pageSize: 6 }).pipe(
      catchError(() => of({ items: [] as PropertySummary[], page: 1, pageSize: 6, totalCount: 0, totalPages: 0 })),
    ),
    { initialValue: undefined },
  );

  constructor() {
    this.seo.set({
      title: 'عقارات للبيع والإيجار في المحلة الكبرى',
      description: 'شقق وفيلات ومحلات للبيع والإيجار في المحلة الكبرى مع كود مرجعي لكل عقار.',
      canonicalPath: '/',
    });
  }

  onQuery(event: Event): void {
    this.currentQuery = (event.target as HTMLInputElement).value;
  }

  search(event: Event): void {
    event.preventDefault();
  }
}
