import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18nService, LanguageService } from '@marseilia/content';
import { ProjectsApiService } from '@marseilia/data-access';
import { ProjectDetail } from '@marseilia/models';
import { projectStatusLabel } from '../../shared/project-status';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-project-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @if (project(); as p) {
      <article class="container-page py-8">
        <nav class="mb-4 text-sm text-ink-600" [attr.aria-label]="i18n.t('مسار التنقل')">
          <a routerLink="/" class="hover:underline">{{ i18n.t('الرئيسية') }}</a>
          <span aria-hidden="true"> / </span>
          <a routerLink="/projects" class="hover:underline">{{ i18n.t('المشروعات') }}</a>
          <span aria-hidden="true"> / </span>
          <span class="text-ink-800">{{ name() }}</span>
        </nav>

        <div class="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div class="space-y-6">
            <header class="card p-6">
              <p class="eyebrow">{{ i18n.t('مشروعات المجموعة') }}</p>
              <h1 class="mt-2 font-display text-3xl font-bold text-ink-900">{{ name() }}</h1>
              <div class="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-600">
                @if (statusLabel()) {
                  <span class="rounded-full bg-brand-tint-soft px-3 py-1 font-semibold text-brand-800">{{ statusLabel() }}</span>
                }
                @if (place()) {
                  <span>{{ place() }}</span>
                }
                @if (delivery()) {
                  <span>{{ i18n.t('التسليم') }}: {{ delivery() }}</span>
                }
              </div>
            </header>

            @if (description()) {
              <section class="card space-y-3 p-6">
                <h2 class="font-display text-lg font-bold text-ink-900">{{ i18n.t('عن المشروع') }}</h2>
                <p class="whitespace-pre-line text-ink-700">{{ description() }}</p>
              </section>
            } @else {
              <section class="card space-y-3 p-6">
                <h2 class="font-display text-lg font-bold text-ink-900">{{ i18n.t('عن المشروع') }}</h2>
                <p class="text-ink-700">
                  {{ i18n.t('المجموعة بتعرض المشروع ده على موقعها، ومكتبنا مابينشرش تفاصيل زيادة عنه لحد ما يتأكد منها. لو مهتم، ابعتلنا وهنرجعلك بالمتاح.') }}
                </p>
              </section>
            }

            @if (developer()) {
              <section class="card space-y-2 p-6">
                <h2 class="font-display text-lg font-bold text-ink-900">{{ i18n.t('المطور') }}</h2>
                <p class="text-ink-700">{{ developer() }}</p>
              </section>
            }
          </div>

          <aside class="space-y-4">
            <div class="card space-y-3 p-5">
              <p class="font-semibold text-ink-900">{{ i18n.t('مهتم بالمشروع؟') }}</p>
              <p class="text-sm text-ink-600">
                {{ i18n.t('ابعتلنا اسم المشروع وهنرجعلك بالوحدات المتاحة والأسعار من المكتب.') }}
              </p>
              <a
                [routerLink]="['/request-property']"
                [queryParams]="{ project: p.slug }"
                class="btn-primary w-full"
              >
                {{ i18n.t('اطلب تفاصيل المشروع') }}
              </a>
              <a routerLink="/projects" class="btn-secondary w-full">{{ i18n.t('كل المشروعات') }}</a>
            </div>

            <div class="card space-y-2 p-5 text-sm text-ink-600">
              <p class="font-semibold text-ink-900">{{ i18n.t('قبل ما تسأل') }}</p>
              <p>{{ i18n.t('المشروع ده من مشروعات المجموعة المنشورة على موقعها، ومكتبنا فرع تابع لمرسيليا جروب.') }}</p>
              <p>{{ i18n.t('الأسعار والوحدات المتاحة بتتأكد من المكتب قبل أي حجز.') }}</p>
            </div>
          </aside>
        </div>
      </article>
    } @else if (missing()) {
      <section class="container-page py-12">
        <h1 class="font-display text-2xl font-bold text-ink-900">{{ i18n.t('تفاصيل المشروع') }}</h1>
        <p class="mt-3 max-w-prose text-ink-700">
          {{ i18n.t('المشروع ده مش منشور عندنا. لو مهتم بمشروع معين، ابعتلنا اسمه وهنرجعلك بالمتاح فعلاً.') }}
        </p>
        <div class="mt-6 flex flex-wrap gap-3">
          <a routerLink="/request-property" class="btn-primary">{{ i18n.t('اطلب تفاصيل مشروع') }}</a>
          <a routerLink="/projects" class="btn-secondary">{{ i18n.t('كل المشروعات') }}</a>
        </div>
      </section>
    } @else {
      <section class="container-page py-12" aria-busy="true">
        <p class="text-ink-600">{{ i18n.t('بنجهّز تفاصيل المشروع...') }}</p>
      </section>
    }
  `,
})
export class ProjectDetailPage {
  readonly i18n = inject(I18nService);
  private readonly language = inject(LanguageService);
  private readonly api = inject(ProjectsApiService);
  private readonly seo = inject(SeoService);
  private readonly route = inject(ActivatedRoute);

  readonly project = signal<ProjectDetail | null>(null);
  readonly missing = signal(false);

  /** Arabic first, English only where the API actually has an English name. */
  readonly name = computed(() => {
    const p = this.project();
    if (!p) return '';
    return this.language.isArabic() ? p.nameAr : (p.nameEn ?? p.nameAr);
  });

  readonly place = computed(() => {
    const p = this.project();
    if (!p) return '';
    return (this.language.isArabic() ? p.locationNameAr : (p.locationNameEn ?? p.locationNameAr)) ?? '';
  });

  readonly developer = computed(() => {
    const p = this.project();
    if (!p) return '';
    return (this.language.isArabic() ? p.developerNameAr : (p.developerNameEn ?? p.developerNameAr)) ?? '';
  });

  /** The page's own language decides: Arabic never falls back to English, English falls back to Arabic. */
  readonly description = computed(() => {
    const p = this.project();
    if (!p) return '';
    return (this.language.isArabic() ? p.descriptionAr : (p.descriptionEn ?? p.descriptionAr)) ?? '';
  });

  readonly statusLabel = computed(() => projectStatusLabel(this.project()?.status, this.i18n.t.bind(this.i18n)));

  /** Month and year only, formatted by hand so the server and the browser cannot disagree. */
  readonly delivery = computed(() => {
    const value = this.project()?.deliveryDate;
    if (!value) return '';
    const [year, month] = value.split('-');
    return year && month ? `${year}/${month}` : year ?? '';
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const slug = params.get('slug') ?? '';
      if (!slug) {
        this.missing.set(true);
        return;
      }
      this.load(slug);
    });
  }

  private load(slug: string): void {
    this.missing.set(false);
    this.api
      .bySlug(slug)
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (project) => {
          this.project.set(project);
          this.seo.set({
            title: this.language.isArabic() ? project.nameAr : (project.nameEn ?? project.nameAr),
            description:
              (this.language.isArabic()
                ? project.descriptionAr
                : (project.descriptionEn ?? project.descriptionAr)
              )?.slice(0, 155) ??
              `${project.nameAr}${project.locationNameAr ? ' - ' + project.locationNameAr : ''}`,
            canonicalPath: `/projects/${project.slug}`,
          });
        },
        error: () => {
          this.project.set(null);
          this.missing.set(true);
        },
      });
  }
}
