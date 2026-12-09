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
  locationNameAr: 'سموحة، الإسكندرية',
  locationNameEn: 'Smouha, Alexandria',
  developerNameAr: 'شركة جراند',
  developerNameEn: 'Grand Co',
  deliveryDate: '2027-06-30',
  status: 'under_construction',
};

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
  });

  it('renders no catalogue section when nothing is published', async () => {
    const element = await render('empty');
    expect(element.textContent).not.toContain('قائمة المشروعات');
  });

  it('keeps the page when the catalogue call fails', async () => {
    const element = await render('error');
    expect(element.textContent).toContain('مشروعات المجموعة');
    expect(element.textContent).not.toContain('قائمة المشروعات');
  });
});
