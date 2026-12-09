import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { NewsApiService } from '@marseilia/data-access';
import { NewsDetail } from '@marseilia/models';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { NewsDetailPage } from './news-detail.page';

const story: NewsDetail = {
  slug: 'najm-marseilia-event-2024',
  titleAr: 'فعالية نجم مارسيليا 2024',
  titleEn: 'Najm Marseilia Event 2024',
  excerptAr: 'احتفال بموظفينا.',
  bodyAr: 'في احتفال بهيج بموظفينا المخلصين، تعرب المجموعة عن تقديرها.',
  heroImageUrl: null,
  sourceUrl: 'https://marseilia.com/ar/najm-marseilia-event-2024/',
  publishedAtUtc: '2024-11-10T00:00:00Z',
};

async function render(found: NewsDetail | null) {
  TestBed.configureTestingModule({
    imports: [NewsDetailPage],
    providers: [
      provideRouter([]),
      {
        provide: SiteBootstrapStore,
        useValue: {
          showProjects: signal(false),
          block: () => null,
          linkedProject: signal(null),
          titleSuffix: () => '',
        },
      },
      {
        provide: ActivatedRoute,
        useValue: { paramMap: of(convertToParamMap({ slug: story.slug })) },
      },
      {
        provide: NewsApiService,
        useValue: { bySlug: () => (found ? of(found) : throwError(() => new Error('404'))) },
      },
    ],
  });
  const fixture = TestBed.createComponent(NewsDetailPage);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('NewsDetailPage', () => {
  it('renders the story with its publication date and a link to the group page it came from', async () => {
    const element = await render(story);
    expect(element.textContent).toContain('فعالية نجم مارسيليا 2024');
    expect(element.textContent).toContain('2024/11/10');
    expect(element.textContent).toContain('في احتفال بهيج');
    const source = element.querySelector(
      'a[href="https://marseilia.com/ar/najm-marseilia-event-2024/"]',
    );
    expect(source).not.toBeNull();
  });

  it('falls back to the archive when the story is not published', async () => {
    const element = await render(null);
    expect(element.textContent).toContain('الخبر مش موجود');
  });

  it('shows the excerpt when there is no body, and invents nothing', async () => {
    const element = await render({ ...story, bodyAr: null });
    expect(element.textContent).toContain('احتفال بموظفينا.');
  });

  it('sends the reader to the group page when the story has no words of ours to show', async () => {
    const element = await render({
      ...story,
      excerptAr: null,
      bodyAr: null,
      slug: 'marseilia-beach-5-ras-el-hekma',
    });

    const link = element.querySelector(
      'a[href="https://marseilia.com/ar/najm-marseilia-event-2024/"]',
    );
    expect(link).not.toBeNull();
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.className).toContain('btn-primary');
    expect(element.textContent).toContain('منشور على موقع مجموعة مرسيليا');
    // No body block at all: nothing of ours is presented as the story.
    expect(element.querySelectorAll('article p.whitespace-pre-line').length).toBe(0);
  });
});
