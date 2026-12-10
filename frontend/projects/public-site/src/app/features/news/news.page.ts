import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService, LanguageService } from '@marseilia/content';
import { NewsApiService } from '@marseilia/data-access';
import { NewsSummary } from '@marseilia/models';
import { EmptyStateComponent, IconComponent, RevealDirective } from '@marseilia/ui';
import { publishedDate } from '../../shared/published-date';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-news',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, RevealDirective, IconComponent],
  template: `
    <section class="border-b border-ink-200 bg-ink-0">
      <div class="container-page section-tight">
        <p class="eyebrow">{{ i18n.t('الأخبار') }}</p>
        <h1 class="mt-3 font-display text-3xl font-bold text-ink-900 sm:text-4xl">
          {{ i18n.t('آخر المستجدات') }}
        </h1>
        <p class="mt-4 max-w-prose text-ink-600">
          {{
            i18n.t(
              'أخبار مجموعة مرسيليا زي ما هي منشورة على موقعها، بتاريخ نشرها الأصلي، ومصدر كل خبر مذكور معاه.'
            )
          }}
        </p>
      </div>
    </section>

    <section appReveal class="section">
      <div class="container-page">
        @if (stories().length) {
          <div class="grid grid-gap sm:grid-cols-2 lg:grid-cols-3">
            @for (story of stories(); track story.slug; let i = $index) {
              <a
                [routerLink]="['/news', story.slug]"
                appReveal
                [appReveal]="i"
                class="card card-hover flex flex-col overflow-hidden"
              >
                @if (story.heroImageUrl) {
                  <div class="card-media aspect-[3/2] overflow-hidden">
                    <img
                      [src]="story.heroImageUrl"
                      [alt]="title(story)"
                      loading="lazy"
                      decoding="async"
                      class="h-full w-full object-cover"
                    />
                  </div>
                }
                <div class="flex flex-1 flex-col gap-2 p-4">
                  <time
                    class="text-xs font-semibold text-ink-500"
                    [attr.datetime]="story.publishedAtUtc"
                  >
                    {{ date(story) }}
                  </time>
                  <span class="font-display text-lg font-bold text-ink-900">{{
                    title(story)
                  }}</span>
                  @if (story.excerptAr) {
                    <p class="text-sm text-ink-600">{{ story.excerptAr }}</p>
                  } @else {
                    <!-- An entry the group published without words of its own: it leads to their
                         page, so the card says so before anyone clicks expecting to read it here. -->
                    <p class="text-xs font-semibold text-brand-700">
                      {{ i18n.t('الخبر على موقع المجموعة') }}
                      <marseilia-icon name="arrow-up-right" size="sm" />
                    </p>
                  }
                </div>
              </a>
            }
          </div>
        } @else {
          <marseilia-empty-state
            [title]="i18n.t('مفيش أخبار منشورة عندنا')"
            [message]="
              i18n.t(
                'أخبار المجموعة بتنزل على موقعهم الأول. لما ننشر خبر هنا، هتلاقيه في الصفحة دي بتاريخه ومصدره.'
              )
            "
          >
            <a routerLink="/group" class="btn-primary">{{ i18n.t('صفحة المجموعة') }}</a>
          </marseilia-empty-state>
        }
      </div>
    </section>
  `,
})
export class NewsPage {
  readonly i18n = inject(I18nService);
  private readonly language = inject(LanguageService);
  private readonly api = inject(NewsApiService);
  private readonly seo = inject(SeoService);

  readonly stories = signal<NewsSummary[]>([]);

  readonly title = (story: NewsSummary): string =>
    this.language.isArabic() ? story.titleAr : (story.titleEn ?? story.titleAr);

  readonly date = (story: NewsSummary): string => publishedDate(story.publishedAtUtc);

  constructor() {
    this.seo.set({
      title: this.i18n.t('آخر المستجدات'),
      description: this.i18n.t(
        'أخبار مجموعة مرسيليا زي ما هي منشورة على موقعها، بتاريخ نشرها الأصلي، ومصدر كل خبر مذكور معاه.',
      ),
      canonicalPath: '/news',
    });
    this.api.list().subscribe({
      next: (stories) => this.stories.set(stories),
      error: () => this.stories.set([]),
    });
  }
}
