import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18nService, LanguageService } from '@marseilia/content';
import { NewsApiService } from '@marseilia/data-access';
import { NewsDetail } from '@marseilia/models';
import { IconComponent } from '@marseilia/ui';
import { publishedDate } from '../../shared/published-date';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-news-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    @if (story(); as s) {
      <article class="container-page py-8">
        <nav class="mb-4 text-sm text-ink-600" [attr.aria-label]="i18n.t('مسار التنقل')">
          <a routerLink="/" class="hover:underline">{{ i18n.t('الرئيسية') }}</a>
          <span aria-hidden="true"> / </span>
          <a routerLink="/news" class="hover:underline">{{ i18n.t('الأخبار') }}</a>
          <span aria-hidden="true"> / </span>
          <span class="text-ink-800">{{ title() }}</span>
        </nav>

        <header class="max-w-prose">
          <time class="text-sm font-semibold text-ink-500" [attr.datetime]="s.publishedAtUtc">{{
            date()
          }}</time>
          <h1 class="mt-2 font-display text-3xl font-bold text-ink-900">{{ title() }}</h1>
        </header>

        @if (s.heroImageUrl) {
          <img
            [src]="s.heroImageUrl"
            [alt]="title()"
            class="mt-6 aspect-[16/9] w-full rounded-xl object-cover"
            loading="eager"
            decoding="async"
          />
        }

        <div class="mt-6 max-w-prose space-y-4 text-ink-700">
          @if (s.bodyAr) {
            <p class="whitespace-pre-line">{{ s.bodyAr }}</p>
          } @else if (s.excerptAr) {
            <p>{{ s.excerptAr }}</p>
          } @else if (s.sourceUrl) {
            <!-- Nothing of theirs to republish here. Say where it is, and make that the action. -->
            <p>{{ i18n.t('الخبر منشور على موقع مجموعة مرسيليا') }}</p>
            <a [href]="s.sourceUrl" rel="noopener" target="_blank" class="btn-primary">
              {{ i18n.t('اقرأ الخبر على موقع المجموعة') }}
              <marseilia-icon name="arrow-up-right" size="sm" />
            </a>
          }
        </div>

        <div class="mt-8 max-w-prose card space-y-2 p-5 text-sm text-ink-600">
          <p class="font-semibold text-ink-900">{{ i18n.t('عن الخبر ده') }}</p>
          <p>
            {{
              i18n.t(
                'الخبر منشور على موقع مجموعة مرسيليا، والصياغة بتاعتهم. التاريخ اللي فوق هو تاريخ النشر الأصلي.'
              )
            }}
          </p>
          @if (s.sourceUrl) {
            <a
              [href]="s.sourceUrl"
              rel="noopener"
              target="_blank"
              class="inline-block font-semibold text-brand-700 hover:underline"
            >
              {{ i18n.t('الخبر على موقع المجموعة') }}
            </a>
          }
        </div>
      </article>
    } @else if (missing()) {
      <section class="container-page py-12">
        <h1 class="font-display text-2xl font-bold text-ink-900">{{ i18n.t('الخبر مش موجود') }}</h1>
        <p class="mt-3 max-w-prose text-ink-700">
          {{ i18n.t('الخبر ده مش منشور عندنا. الأخبار المنشورة كلها في صفحة الأخبار.') }}
        </p>
        <a routerLink="/news" class="btn-primary mt-6">{{ i18n.t('كل الأخبار') }}</a>
      </section>
    } @else {
      <section class="container-page py-12" aria-busy="true">
        <p class="text-ink-600">{{ i18n.t('بنجهّز الخبر...') }}</p>
      </section>
    }
  `,
})
export class NewsDetailPage {
  readonly i18n = inject(I18nService);
  private readonly language = inject(LanguageService);
  private readonly api = inject(NewsApiService);
  private readonly seo = inject(SeoService);
  private readonly route = inject(ActivatedRoute);

  readonly story = signal<NewsDetail | null>(null);
  readonly missing = signal(false);

  readonly title = computed(() => {
    const s = this.story();
    if (!s) return '';
    return this.language.isArabic() ? s.titleAr : (s.titleEn ?? s.titleAr);
  });

  readonly date = computed(() => publishedDate(this.story()?.publishedAtUtc));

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
        next: (story) => {
          this.story.set(story);
          this.seo.set({
            title: this.language.isArabic() ? story.titleAr : (story.titleEn ?? story.titleAr),
            description: story.excerptAr?.slice(0, 155) ?? story.titleAr,
            canonicalPath: `/news/${story.slug}`,
          });
        },
        error: () => {
          this.story.set(null);
          this.missing.set(true);
        },
      });
  }
}
