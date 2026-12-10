import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18nService, LanguageService } from '@marseilia/content';
import { NewsApiService } from '@marseilia/data-access';
import { NewsDetail } from '@marseilia/models';
import { IconComponent } from '@marseilia/ui';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { publishedDate } from '../../shared/published-date';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-news-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, PublicPageHeaderComponent],
  templateUrl: './news-detail.page.html',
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
