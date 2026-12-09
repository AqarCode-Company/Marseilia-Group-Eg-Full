
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { PropertiesApiService } from '@marseilia/data-access';
import { I18nService, SiteBootstrapStore } from '@marseilia/content';
import { CountUpDirective, PropertyCardComponent, RevealDirective, SkeletonComponent, WhatsAppButtonComponent } from '@marseilia/ui';
import { EMPTY_FILTERS, PropertySummary } from '@marseilia/models';
import { formatEgyptianPhone } from '@marseilia/util';
import { GROUP_PROJECT_SHOTS } from '../../shared/group-projects';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PropertyCardComponent, SkeletonComponent, WhatsAppButtonComponent, RevealDirective, CountUpDirective],
  template: `
    <!-- Hero: a still photograph from the group's own projects, drifting the way the film used to.
         The film itself now sits in its own strip below, where nothing of ours sits on top of it. -->
    <section class="relative isolate overflow-hidden brand-pattern">
      <img
        [src]="heroStill()"
        [alt]="heroAlt()"
        class="hero-film absolute inset-0 -z-10 h-full w-full object-cover object-[50%_32%]"
      />
      <div class="absolute inset-0 -z-10 bg-gradient-to-t from-brand-950/85 via-brand-950/30 to-brand-950/20"></div>
      <div class="container-page flex min-h-[clamp(30rem,68svh,46rem)] flex-col justify-end pb-14 pt-24 sm:min-h-[clamp(34rem,74svh,50rem)] sm:pb-20 lg:pb-24">
        <form
          class="mx-auto w-full max-w-2xl rounded-lg bg-brand-950/45 p-2.5 shadow-lg ring-1 ring-white/15 backdrop-blur-sm sm:p-3"
          (submit)="search($event)"
        >
          <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label class="sr-only" for="home-q">{{ i18n.t('بتدور على إيه؟') }}</label>
            <input
              id="home-q"
              name="q"
              class="field flex-1"
              [placeholder]="i18n.t('مثال: شقة ٣ غرف في شارع الإنتاج')"
              [value]="query()"
              (input)="onQuery($event)"
            />
            <button type="submit" class="btn-accent">{{ i18n.t('ابحث') }}</button>
          </div>
        </form>
      </div>
    </section>

    <!-- The group's own film, on its own: full width, no caption, no scrim, no search field.
         Every frame already carries their burned-in counter and QR mark, so nothing of ours may sit on it. -->
    <section class="bg-brand-950">
      @if (!reduceMotion()) {
        <video
          class="block h-auto w-full"
          autoplay
          muted
          loop
          playsinline
          preload="metadata"
          [poster]="filmPoster()"
          aria-hidden="true"
          tabindex="-1"
        >
          <source [src]="heroVideoMobile()!" media="(max-width: 640px)" type="video/mp4" />
          <source [src]="heroVideo()!" type="video/mp4" />
        </video>
      } @else {
        <img [src]="filmPoster()" [attr.alt]="i18n.t('مرسيليا بيتش ٥')" class="block h-auto w-full" />
      }
    </section>

    <!-- The verified facts, straight from the research package. -->
    <section appReveal class="container-page grid grid-gap section-tight sm:grid-cols-2 lg:grid-cols-3">
      <article class="card space-y-2 p-5">
        <p class="eyebrow">{{ i18n.t('المكتب') }}</p>
        @if (addressFull()) {
          <p class="text-sm font-semibold leading-relaxed text-ink-900">{{ addressFull() }}</p>
        }
        @if (hours()) {
          <p class="text-sm text-ink-600">{{ hours() }}</p>
        }
        @if (plusCode()) {
          <p class="text-xs text-ink-500">{{ i18n.t('بلس كود') }} <bdi class="numeric">{{ plusCode() }}</bdi></p>
        }
        <a routerLink="/contact" class="inline-block pt-1 text-sm font-semibold text-accent-700 hover:underline"
          >{{ i18n.t('الموقع والاتجاهات') }}</a
        >
      </article>

      <article class="card space-y-2 p-5">
        <p class="eyebrow">{{ i18n.t('الكلام المباشر') }}</p>
        @if (hotline()) {
          <a [href]="'tel:' + hotline()" class="block font-display text-2xl font-bold text-ink-900">
            <bdi class="numeric">{{ hotline() }}</bdi>
            <span class="text-sm font-medium text-ink-500">{{ i18n.t('الخط الساخن') }}</span>
          </a>
        }
        @if (phone()) {
          <a [href]="'tel:' + phone()" class="block text-sm text-ink-700 hover:text-accent-700">
            {{ i18n.t('موبايل') }} <bdi class="numeric">{{ phoneLabel() }}</bdi>
          </a>
        }
        @if (landline()) {
          <a [href]="'tel:' + landline()" class="block text-sm text-ink-700 hover:text-accent-700">
            {{ i18n.t('أرضي') }} <bdi class="numeric">{{ landline() }}</bdi>
          </a>
        }
        <div class="pt-1">
          <marseilia-whatsapp-button [phone]="whatsapp()" message="السلام عليكم، مهتم بعقار من الموقع." [label]="i18n.t('واتساب')" />
        </div>
      </article>

      <article class="card space-y-2 p-5 sm:col-span-2 lg:col-span-1">
        <p class="eyebrow">{{ i18n.t('المشروع المرتبط') }}</p>
        @if (linkedProject()) {
          <p class="font-display text-lg font-bold text-ink-900">{{ linkedProject() }}</p>
          <p class="text-sm text-ink-600">{{ services() ?? i18n.t('بيع وتأجير ووساطة عقارية.') }}</p>
        } @else {
          <p class="text-sm text-ink-600">{{ services() ?? i18n.t('بيع وتأجير ووساطة عقارية.') }}</p>
        }
        @if (groupWebsite()) {
          <a [href]="groupWebsite()" target="_blank" rel="noopener" class="inline-block pt-1 text-sm font-semibold text-accent-700 hover:underline"
            >{{ i18n.t('موقع مرسيليا جروب') }}</a
          >
        }
      </article>
    </section>

    <!-- The group's own three claims, kept in a content block so the owner edits them in the
         dashboard. The list inside the block is drawn as three cards, not as bullets. -->
    @if (whyBody()) {
      <section appReveal class="section">
        <div class="container-page">
          <div class="section-head max-w-prose">
            <p class="eyebrow">{{ i18n.t('المجموعة') }}</p>
            <h2 class="mt-3 font-display text-2xl font-bold text-ink-900 sm:text-3xl">
              {{ whyTitle() ?? i18n.t('لماذا مرسيليا') }}
            </h2>
          </div>
          <div
            class="text-sm leading-relaxed text-ink-700 [&_li]:rounded-lg [&_li]:bg-white [&_li]:p-6 [&_li]:shadow-sm [&_li]:ring-1 [&_li]:ring-line [&_strong]:mb-2 [&_strong]:block [&_strong]:font-display [&_strong]:text-base [&_strong]:text-ink-900 [&_ul]:grid [&_ul]:list-none [&_ul]:gap-5 sm:[&_ul]:grid-cols-3 sm:[&_ul]:gap-6 lg:[&_ul]:gap-8"
            [innerHTML]="whyBody()"
          ></div>
        </div>
      </section>
    }

    <!-- The group's own projects, as a snapping carousel: the same six photographs the group page
         shows, one card each, with a way through to the full gallery. -->
    <section appReveal class="section border-t border-ink-200 bg-ink-0">
      <div class="container-page">
        <div class="section-head flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="eyebrow">{{ i18n.t('من مشروعات المجموعة') }}</p>
            <h2 class="mt-3 font-display text-2xl font-bold text-ink-900 sm:text-3xl">{{ i18n.t('مشروعات المجموعة') }}</h2>
          </div>
          <div class="flex items-center gap-2">
            <a routerLink="/projects" class="btn-secondary">{{ i18n.t('كل المشروعات') }}</a>
            <!-- One control for the carousel, in the site's own palette. The track has no
                 scrollbar of its own, so this is the only way it moves by hand. -->
            <button
              type="button"
              class="btn-secondary size-11 justify-center p-0"
              [attr.aria-label]="i18n.t('التالي')"
              (click)="scrollTrack(track, 1)"
            >
              <svg class="size-5 text-accent-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              class="btn-secondary size-11 justify-center p-0"
              [attr.aria-label]="i18n.t('السابق')"
              (click)="scrollTrack(track, -1)"
            >
              <svg class="size-5 text-accent-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </div>
        </div>
        <ul #track class="carousel-track -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-6 sm:px-0">
          @for (shot of projectShots; track shot.src; let i = $index) {
            <li appReveal [appReveal]="i" class="w-[80%] shrink-0 sm:w-[46%] lg:w-[32%]">
              <figure class="card card-hover h-full overflow-hidden">
                <div class="card-media aspect-[4/3] overflow-hidden">
                  <img
                    [src]="shot.src"
                    [srcset]="shot.srcset"
                    sizes="(min-width: 1024px) 32vw, (min-width: 640px) 46vw, 80vw"
                    [attr.alt]="i18n.t(shot.alt)"
                    loading="lazy"
                    decoding="async"
                    class="h-full w-full object-cover"
                  />
                </div>
                <figcaption class="px-4 py-3 text-sm font-semibold text-ink-900">{{ i18n.t(shot.caption) }}</figcaption>
              </figure>
            </li>
          }
        </ul>
      </div>
    </section>

    <!-- The group's own figures. Each number is taken out of the sentence the owner edits, so the
         counter and the wording can never disagree. -->
    @if (stats().length) {
      <section appReveal class="section border-y border-ink-200 bg-ink-100">
        <div class="container-page">
          <div class="grid grid-gap text-center sm:grid-cols-3">
            @for (stat of stats(); track stat.label; let i = $index) {
              <div appReveal [appReveal]="i">
                <p class="font-display text-4xl font-bold text-ink-900 sm:text-5xl">
                  <span [appCountUp]="stat.value" [appCountUpDuration]="1400">0</span>{{ stat.suffix }}
                </p>
                <p class="mx-auto mt-3 max-w-[22ch] text-sm leading-relaxed text-ink-600">{{ stat.label }}</p>
              </div>
            }
          </div>
        </div>
      </section>
    }

    <section appReveal class="container-page section">
      <div class="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 class="font-display text-2xl font-bold text-ink-900">{{ i18n.t('أحدث العقارات') }}</h2>
          <p class="text-sm text-ink-600">{{ i18n.t('آخر ما نزل على الموقع.') }}</p>
        </div>
        <a routerLink="/properties" class="text-sm font-semibold text-accent-700 hover:underline">{{ i18n.t('كل العقارات') }}</a>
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
            <p class="font-display text-xl font-bold text-brand-900">{{ i18n.t('القائمة بتتحدث كل أسبوع') }}</p>
            <p class="max-w-prose text-sm text-ink-700">
              {{ i18n.t('مفيش عقارات منشورة على الموقع في اللحظة دي. سيب طلبك بالتفاصيل اللي بتدور عليها، وهنكلمك أول ما ينزل المناسب بدل ما تلف على إعلانات قديمة.') }}
            </p>
            <div class="mt-1 flex flex-wrap justify-center gap-2">
              <a routerLink="/request-property" class="btn-primary">{{ i18n.t('اطلب عقار') }}</a>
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
        <h2 class="font-display text-2xl font-bold text-white sm:text-3xl">{{ i18n.t('كلمنا') }}</h2>
        <p class="mx-auto mt-2 max-w-xl text-white/75">{{ i18n.t('فريق الفرع بيرد على أسئلتك عن أي عقار، من أول سؤال لحد المعاينة.') }}</p>
        <div class="mt-5 flex flex-wrap justify-center gap-3">
          @if (hotline()) {
            <a [href]="'tel:' + hotline()" class="btn-primary">
              {{ i18n.t('الخط الساخن') }} <bdi class="numeric">{{ hotline() }}</bdi>
            </a>
          }
          <a routerLink="/contact" class="btn-secondary">{{ i18n.t('صفحة التواصل') }}</a>
        </div>
      </div>
    </section>

  `,
})
export class HomePage {
  private readonly api = inject(PropertiesApiService);
  private readonly store = inject(SiteBootstrapStore);
  readonly i18n = inject(I18nService);
  private readonly seo = inject(SeoService);

  readonly query = () => this.currentQuery;
  private currentQuery = '';

  readonly siteName = this.store.siteName;
  /** The group's own project photographs, shared with the group page. */
  readonly projectShots = GROUP_PROJECT_SHOTS;
  /** The owner's own "why us" block, drawn as cards. */
  /** Moves the carousel by one card. The direction flips in Arabic, where the track starts at
   *  the right edge, and the jump is instant for a visitor who asked for reduced motion. */
  scrollTrack(track: HTMLElement, direction: 1 | -1): void {
    const card = track.querySelector('li') as HTMLElement | null;
    const step = card ? card.offsetWidth + 24 : Math.round(track.clientWidth * 0.8);
    const rtl = getComputedStyle(track).direction === 'rtl';
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    track.scrollBy({ left: direction * step * (rtl ? -1 : 1), behavior: reduced ? 'auto' : 'smooth' });
  }

  readonly whyTitle = computed(() => this.store.blockTitle('home.why'));
  readonly whyBody = computed(() => this.store.block('home.why'));
  /** The group's three figures, read out of the sentences the owner edits in the dashboard. */
  readonly stats = computed(() => {
    const rows = [
      { phrase: this.store.groupExperience(), suffix: '+' },
      { phrase: this.store.groupFamilies(), suffix: '' },
      { phrase: this.store.groupProjectsCount(), suffix: '+' },
    ];
    return rows
      .map((row) => {
        const value = figureIn(row.phrase);
        if (!value) return null;
        const thousands = /آلاف|ألف/.test(row.phrase ?? '');
        return {
          value,
          suffix: thousands ? ' ' + this.i18n.t('آلاف') : row.suffix,
          /* The English rows lead with "More than 20 ...", so the same label strip has to drop that
         prefix as well as the figure. Arabic phrases do not match it and are untouched. */
      label: row.phrase!.replace(/^(?:more than|over)\s*/i, '').replace(/[٠-٩0-9,]+\s*/, '').trim(),
        };
      })
      .filter((row): row is { value: number; suffix: string; label: string } => row !== null);
  });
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
  /* The hero is a still photograph now, drifting slowly the way the film used to. It is the same
     Beach 5 shot the poster used, so the page keeps the frame visitors already saw. */
  readonly heroStill = computed(() => this.store.heroImage() ?? '/img/hero-beach5.webp');
  /* The film's poster is a photograph of the same project, never a frame of the clip: their film
     burns a counter and a QR mark into every frame, and a poster would freeze them on screen. */
  readonly filmPoster = signal('/img/projects/beach5-03-1402.webp');
  readonly contactVideo = signal<string | null>('/video/contact-us.mp4');
  readonly contactPoster = signal('/img/contact-poster.webp');

  /* Motion is a preference, not a default: with reduce-motion the hero falls back to the
     poster still and nothing autoplays. */
  readonly reduceMotion = signal(false);
  readonly heroAlt = () => this.store.media()?.heroImageAlt ?? this.store.siteName();
  readonly phoneLabel = () => formatEgyptianPhone(this.phone());

  readonly heroTitle = computed(() => this.store.blockTitle('home.hero') ?? this.i18n.t('عقار تعرفه، بسعر مكتوب، وكود تقدر ترجعله.'));
  readonly heroBody = computed(
    () =>
      this.store.block('home.hero') ??
      this.i18n.t('<p>شقق وفيلات ومحلات للبيع والإيجار من مرسيليا. كل عقار بكود مرجعي، وكل سعر مكتوب أو مكتوب إنه عند الطلب.</p>'),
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
      title: this.i18n.t('عقارات للبيع والإيجار'),
      description: this.i18n.t('شقق وفيلات ومحلات للبيع والإيجار مع كود مرجعي لكل عقار.'),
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

/** Arabic-Indic digits as Latin ones, so a figure can be read out of an Arabic sentence. */
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function figureIn(phrase: string | null): number {
  if (!phrase) return 0;
  const latin = phrase.replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));
  const match = latin.match(/[0-9]+/);
  return match ? Number(match[0]) : 0;
}
