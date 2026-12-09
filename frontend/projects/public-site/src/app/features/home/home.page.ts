
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PropertiesApiService } from '@marseilia/data-access';
import { SiteBootstrapStore } from '@marseilia/content';
import { PropertyCardComponent, SkeletonComponent, WhatsAppButtonComponent } from '@marseilia/ui';
import { EMPTY_FILTERS, PropertySummary } from '@marseilia/models';
import { formatEgyptianPhone } from '@marseilia/util';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PropertyCardComponent, SkeletonComponent, WhatsAppButtonComponent],
  template: `
    <!-- Hero: the dark branded surface until a real photograph is supplied. -->
    <section class="relative isolate overflow-hidden brand-pattern">
      @if (heroVideo() && !reduceMotion()) {
        <video
          class="absolute inset-0 -z-10 h-full w-full object-cover"
          autoplay
          muted
          loop
          playsinline
          preload="metadata"
          [poster]="heroPoster()"
          aria-hidden="true"
          tabindex="-1"
        >
          <source [src]="heroVideoMobile()!" media="(max-width: 640px)" type="video/mp4" />
          <source [src]="heroVideo()!" type="video/mp4" />
        </video>
        <div class="absolute inset-0 -z-10 bg-brand-950/75"></div>
      } @else if (heroImage()) {
        <img [src]="heroImage()!" [alt]="heroAlt()" class="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div class="absolute inset-0 -z-10 bg-brand-950/75"></div>
      }
      <div class="container-page py-12 lg:py-20">
        <div class="frame-gold px-6 py-10 sm:px-12 sm:py-14">
          <p class="eyebrow text-accent-300">{{ category() ?? siteName() }}</p>
          <h1 class="mt-4 max-w-3xl font-display text-4xl font-bold leading-tight text-white sm:text-5xl">
            {{ heroTitle() }}
          </h1>
          <div class="mt-5 max-w-2xl text-lg text-white/85 [&_p]:m-0" [innerHTML]="heroBody()"></div>

          <form class="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center" (submit)="search($event)">
            <label class="sr-only" for="home-q">بتدور على إيه؟</label>
            <input
              id="home-q"
              name="q"
              class="field flex-1"
              placeholder="مثال: شقة ٣ غرف في شارع الإنتاج"
              [value]="query()"
              (input)="onQuery($event)"
            />
            <button type="submit" class="btn-accent">ابحث</button>
          </form>

          <div class="mt-5 flex flex-wrap gap-2 text-sm">
            <a
              routerLink="/properties"
              [queryParams]="{ listingType: 'sale' }"
              class="rounded-pill border border-white/25 px-3.5 py-1.5 text-white/85 transition-colors hover:border-accent-400 hover:text-white"
              >عقارات للبيع</a
            >
            <a
              routerLink="/properties"
              [queryParams]="{ listingType: 'rent' }"
              class="rounded-pill border border-white/25 px-3.5 py-1.5 text-white/85 transition-colors hover:border-accent-400 hover:text-white"
              >عقارات للإيجار</a
            >
            <a
              routerLink="/sell-or-rent"
              class="rounded-pill border border-white/25 px-3.5 py-1.5 text-white/85 transition-colors hover:border-accent-400 hover:text-white"
              >اعرض عقارك</a
            >
          </div>
        </div>
      </div>
    </section>

    <!-- The verified facts, straight from the research package. -->
    <section class="container-page grid gap-4 pt-8 sm:grid-cols-2 lg:grid-cols-3">
      <article class="card space-y-2 p-5">
        <p class="eyebrow">المكتب</p>
        @if (addressFull()) {
          <p class="text-sm font-semibold leading-relaxed text-ink-900">{{ addressFull() }}</p>
        }
        @if (hours()) {
          <p class="text-sm text-ink-600">{{ hours() }}</p>
        }
        @if (plusCode()) {
          <p class="text-xs text-ink-500">بلس كود <bdi class="numeric">{{ plusCode() }}</bdi></p>
        }
        <a routerLink="/contact" class="inline-block pt-1 text-sm font-semibold text-accent-700 hover:underline"
          >الموقع والاتجاهات</a
        >
      </article>

      <article class="card space-y-2 p-5">
        <p class="eyebrow">الكلام المباشر</p>
        @if (hotline()) {
          <a [href]="'tel:' + hotline()" class="block font-display text-2xl font-bold text-ink-900">
            <bdi class="numeric">{{ hotline() }}</bdi>
            <span class="text-sm font-medium text-ink-500">الخط الساخن</span>
          </a>
        }
        @if (phone()) {
          <a [href]="'tel:' + phone()" class="block text-sm text-ink-700 hover:text-accent-700">
            موبايل <bdi class="numeric">{{ phoneLabel() }}</bdi>
          </a>
        }
        @if (landline()) {
          <a [href]="'tel:' + landline()" class="block text-sm text-ink-700 hover:text-accent-700">
            أرضي <bdi class="numeric">{{ landline() }}</bdi>
          </a>
        }
        <div class="pt-1">
          <marseilia-whatsapp-button [phone]="whatsapp()" message="السلام عليكم، مهتم بعقار من الموقع." label="واتساب" />
        </div>
      </article>

      <article class="card space-y-2 p-5 sm:col-span-2 lg:col-span-1">
        <p class="eyebrow">المشروع المرتبط</p>
        @if (linkedProject()) {
          <p class="font-display text-lg font-bold text-ink-900">{{ linkedProject() }}</p>
          <p class="text-sm text-ink-600">{{ services() ?? 'بيع وتأجير ووساطة عقارية.' }}</p>
        } @else {
          <p class="text-sm text-ink-600">{{ services() ?? 'بيع وتأجير ووساطة عقارية.' }}</p>
        }
        @if (groupWebsite()) {
          <a [href]="groupWebsite()" target="_blank" rel="noopener" class="inline-block pt-1 text-sm font-semibold text-accent-700 hover:underline"
            >موقع مرسيليا جروب</a
          >
        }
      </article>
    </section>

    <!-- The group's own contact film, the second background video their home page carries. -->
    <section class="relative isolate overflow-hidden bg-brand-950">
      @if (contactVideo() && !reduceMotion()) {
        <video
          class="absolute inset-0 -z-10 h-full w-full object-cover"
          autoplay
          muted
          loop
          playsinline
          preload="metadata"
          [poster]="contactPoster()"
          aria-hidden="true"
          tabindex="-1"
        >
          <source [src]="contactVideo()!" type="video/mp4" />
        </video>
      } @else {
        <img [src]="contactPoster()" alt="" class="absolute inset-0 -z-10 h-full w-full object-cover" />
      }
      <div class="absolute inset-0 -z-10 bg-brand-950/70"></div>
      <div class="container-page py-14 text-center">
        <h2 class="font-display text-2xl font-bold text-white sm:text-3xl">كلمنا</h2>
        <p class="mx-auto mt-2 max-w-xl text-white/75">فريق الفرع بيرد على أسئلتك عن أي عقار، من أول سؤال لحد المعاينة.</p>
        <div class="mt-5 flex flex-wrap justify-center gap-3">
          @if (hotline()) {
            <a [href]="'tel:' + hotline()" class="btn-primary">
              الخط الساخن <bdi class="numeric">{{ hotline() }}</bdi>
            </a>
          }
          <a routerLink="/contact" class="btn-secondary">صفحة التواصل</a>
        </div>
      </div>
    </section>

    <section class="container-page py-12">
      <div class="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 class="font-display text-2xl font-bold text-ink-900">أحدث العقارات</h2>
          <p class="text-sm text-ink-600">آخر ما نزل على الموقع.</p>
        </div>
        <a routerLink="/properties" class="text-sm font-semibold text-accent-700 hover:underline">كل العقارات</a>
      </div>

      @if (listings() === undefined) {
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          @for (i of [1, 2, 3]; track i) {
            <marseilia-skeleton height="18rem" />
          }
        </div>
      } @else if (listings()?.items?.length) {
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          @for (item of listings()!.items; track item.id) {
            <marseilia-property-card [property]="item" />
          }
        </div>
      } @else {
        <div class="card overflow-hidden">
          <div class="brand-pattern-light flex flex-col items-center gap-3 px-6 py-14 text-center">
            <p class="font-display text-xl font-bold text-brand-900">القائمة بتتحدث كل أسبوع</p>
            <p class="max-w-prose text-sm text-ink-700">
              مفيش عقارات منشورة على الموقع في اللحظة دي. سيب طلبك بالتفاصيل اللي بتدور عليها، وهنكلمك أول ما ينزل
              المناسب بدل ما تلف على إعلانات قديمة.
            </p>
            <div class="mt-1 flex flex-wrap justify-center gap-2">
              <a routerLink="/request-property" class="btn-primary">اطلب عقار</a>
              @if (phone()) {
                <a [href]="'tel:' + phone()" class="btn-secondary">
                  <bdi class="numeric">{{ phoneLabel() }}</bdi>
                </a>
              }
            </div>
          </div>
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

  readonly siteName = this.store.siteName;
  readonly category = computed(() => this.store.identity()?.categoryAr ?? null);
  readonly phone = this.store.phone;
  readonly whatsapp = () => this.store.contact()?.whatsApp ?? null;
  readonly hotline = this.store.hotline;
  readonly landline = this.store.landline;
  readonly hours = this.store.hours;
  readonly plusCode = () => this.store.contact()?.plusCode ?? null;
  readonly addressFull = this.store.addressFull;
  readonly relation = this.store.relation;
  readonly services = this.store.services;
  readonly linkedProject = this.store.linkedProject;
  readonly groupWebsite = this.store.groupWebsite;
  readonly heroImage = this.store.heroImage;

  /* The group's own films. Downloaded, re-encoded and served from /video; the poster is a
     frame from the same clip so nothing jumps when playback starts. */
  readonly heroVideo = signal<string | null>('/video/hero-1600.mp4');
  readonly heroVideoMobile = signal<string | null>('/video/hero-720.mp4');
  /* A still photograph, not a frame from the clip: their film carries a countdown number
     burned into every frame, and it would sit right behind the headline. */
  readonly heroPoster = signal('/img/hero-beach5.webp');
  readonly contactVideo = signal<string | null>('/video/contact-us.mp4');
  readonly contactPoster = signal('/img/contact-poster.webp');

  /* Motion is a preference, not a default: with reduce-motion the hero falls back to the
     poster still and nothing autoplays. */
  readonly reduceMotion = signal(false);
  readonly heroAlt = () => this.store.media()?.heroImageAlt ?? this.store.siteName();
  readonly phoneLabel = () => formatEgyptianPhone(this.phone());

  readonly heroTitle = computed(() => this.store.blockTitle('home.hero') ?? 'عقار تعرفه، بسعر مكتوب، وكود تقدر ترجعله.');
  readonly heroBody = computed(
    () =>
      this.store.block('home.hero') ??
      '<p>شقق وفيلات ومحلات للبيع والإيجار من مرسيليا. كل عقار بكود مرجعي، وكل سعر مكتوب أو مكتوب إنه عند الطلب.</p>',
  );

  readonly listings = toSignal(
    this.api.search({ ...EMPTY_FILTERS, pageSize: 6 }).pipe(
      catchError(() => of({ items: [] as PropertySummary[], page: 1, pageSize: 6, totalCount: 0, totalPages: 0 })),
    ),
    { initialValue: undefined },
  );

  constructor() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reduceMotion.set(query.matches);
      query.addEventListener?.('change', (event) => this.reduceMotion.set(event.matches));
    }
    this.seo.set({
      title: 'عقارات للبيع والإيجار',
      description: 'شقق وفيلات ومحلات للبيع والإيجار مع كود مرجعي لكل عقار.',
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
