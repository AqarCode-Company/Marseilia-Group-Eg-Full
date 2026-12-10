import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { ProjectsApiService } from '@marseilia/data-access';
import { ProjectSummary } from '@marseilia/models';
import { of, throwError } from 'rxjs';
import { ProjectsPage } from './projects.page';

const project: ProjectSummary = {
  slug: 'grand-view',
  nameAr: 'جراند فيو',
  nameEn: 'Grand View',
  excerptAr: 'مشروع سكني على مساحة ٤٠ فدان.',
  excerptEn: 'A residential project on forty feddans.',
  locationNameAr: 'سموحة، الإسكندرية',
  locationNameEn: 'Smouha, Alexandria',
  developerNameAr: 'شركة جراند',
  developerNameEn: 'Grand Co',
  deliveryDate: '2027-06-30',
  status: 'under_construction',
};

/** The catalogue's own heading, so a substring of the empty state's title cannot stand in for it. */
function catalogueHeadings(element: HTMLElement): string[] {
  return [...element.querySelectorAll('h2')]
    .map((heading) => heading.textContent?.trim() ?? '')
    .filter((text) => text === 'قائمة المشروعات');
}

async function render(result: 'rows' | 'empty' | 'error') {
  TestBed.configureTestingModule({
    imports: [ProjectsPage],
    providers: [
      provideRouter([]),
      {
        provide: SiteBootstrapStore,
        useValue: { showProjects: signal(false), block: () => null, linkedProject: signal(null), titleSuffix: () => '' },
      },
      {
        provide: ProjectsApiService,
        useValue: {
          list: () =>
            result === 'rows' ? of([project]) : result === 'empty' ? of([]) : throwError(() => new Error('down')),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(ProjectsPage);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('ProjectsPage catalogue', () => {
  it('renders one card per published project, linked by slug', async () => {
    const element = await render('rows');
    const links = [...element.querySelectorAll('a')].filter((a) => a.getAttribute('href') === '/projects/grand-view');
    expect(links).toHaveLength(1);
    expect(links[0].textContent).toContain('جراند فيو');
    expect(links[0].textContent).toContain('تحت الإنشاء');
    expect(links[0].textContent).toContain('مشروع سكني على مساحة ٤٠ فدان');
  });

  it('renders no catalogue section when nothing is published', async () => {
    const element = await render('empty');
    expect(catalogueHeadings(element)).toEqual([]);
    expect(element.querySelectorAll('a[href^="/projects/"]')).toHaveLength(0);
    expect(element.textContent).toContain('قائمة المشروعات الكاملة تحت التأكيد');
  });

  it('keeps the page when the catalogue call fails', async () => {
    const element = await render('error');
    expect(element.textContent).toContain('مشروعات المجموعة');
    expect(catalogueHeadings(element)).toEqual([]);
  });
});
