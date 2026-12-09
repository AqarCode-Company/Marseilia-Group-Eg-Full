import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NewsApiService } from '@marseilia/data-access';
import { NewsSummary } from '@marseilia/models';
import { of, throwError } from 'rxjs';
import { NewsPage } from './news.page';

const story: NewsSummary = {
  slug: 'najm-marseilia-event-2024',
  titleAr: 'فعالية نجم مارسيليا 2024',
  titleEn: 'Najm Marseilia Event 2024',
  excerptAr: 'احتفال بموظفينا المخلصين والموهوبين.',
  heroImageUrl: null,
  publishedAtUtc: '2024-11-10T00:00:00Z',
};

async function render(stories: NewsSummary[] | 'error') {
  TestBed.configureTestingModule({
    imports: [NewsPage],
    providers: [
      provideRouter([]),
      {
        provide: NewsApiService,
        useValue: {
          list: () => (stories === 'error' ? throwError(() => new Error('down')) : of(stories)),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(NewsPage);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('NewsPage', () => {
  it('renders one card per story, linked by slug, with the original publication date', async () => {
    const element = await render([story]);
    const link = element.querySelector('a[href="/news/najm-marseilia-event-2024"]');
    expect(link).not.toBeNull();
    expect(link?.textContent).toContain('فعالية نجم مارسيليا 2024');
    expect(link?.textContent).toContain('2024/11/10');
  });

  it('shows the empty state when nothing is published', async () => {
    const element = await render([]);
    expect(element.textContent).toContain('مفيش أخبار منشورة عندنا');
  });

  it('shows the empty state when the archive call fails', async () => {
    const element = await render('error');
    expect(element.textContent).toContain('مفيش أخبار منشورة عندنا');
  });

  it('marks an entry with no words of the group as one that leads to their site', async () => {
    const element = await render([
      {
        ...story,
        slug: 'marseilia-beach-5-ras-el-hekma',
        titleAr: 'مرسيليا بيتش 5 رأس الحكمة',
        excerptAr: null,
      },
      story,
    ]);

    expect(element.textContent).toContain('الخبر على موقع المجموعة');
    // The hosted story next to it carries its own excerpt and no such marker.
    expect(element.textContent).toContain('احتفال بموظفينا المخلصين والموهوبين.');
  });
});
