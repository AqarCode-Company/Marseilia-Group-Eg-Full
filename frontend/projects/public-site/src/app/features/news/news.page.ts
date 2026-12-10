import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService, LanguageService } from '@marseilia/content';
import { NewsApiService } from '@marseilia/data-access';
import { NewsSummary } from '@marseilia/models';
import { EmptyStateComponent, IconComponent, RevealDirective } from '@marseilia/ui';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { publishedDate } from '../../shared/published-date';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-news',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, RevealDirective, IconComponent, PublicPageHeaderComponent],
  templateUrl: './news.page.html',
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
