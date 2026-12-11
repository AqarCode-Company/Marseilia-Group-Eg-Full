import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { NewsApiService } from '@marseilia/data-access';
import { I18nService } from '@marseilia/content';
import { NewsSummary } from '@marseilia/models';
import { FALLBACK_NEWS } from '../home.data';

@Component({
  selector: 'marseilia-home-news',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './home-news.section.html',
})
export class HomeNewsSection {
  private readonly newsApi = inject(NewsApiService);
  readonly i18n = inject(I18nService);

  private readonly apiNews = toSignal(
    this.newsApi.list(5).pipe(catchError(() => of([] as NewsSummary[]))),
    { initialValue: [] as NewsSummary[] },
  );

  readonly newsItems = computed(() => {
    const live = this.apiNews();
    return live.length ? live : FALLBACK_NEWS;
  });
  readonly featuredNews = computed(() => this.newsItems()[0] ?? null);
  readonly secondaryNews = computed(() => this.newsItems().slice(1, 5));

  title(story: NewsSummary): string {
    return this.i18n.pick(story.titleAr, story.titleEn ?? this.i18n.t(story.titleAr));
  }

  excerpt(story: NewsSummary): string {
    return story.excerptAr ? this.i18n.t(story.excerptAr) : '';
  }

  formatNewsDate(iso: string): string {
    try {
      const locale = this.i18n.isArabic() ? 'ar-EG' : 'en-US';
      return new Date(iso).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return iso;
    }
  }
}
