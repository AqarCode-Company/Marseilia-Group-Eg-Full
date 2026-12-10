import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { ProjectsApiService } from '@marseilia/data-access';
import { ProjectDetail } from '@marseilia/models';
import { of, throwError } from 'rxjs';
import { ProjectDetailPage } from './project-detail.page';

const project: ProjectDetail = {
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
  status: 'ready',
  descriptionAr: 'كمبوند سكني على مساحة ٤٠ فدان.',
  descriptionEn: 'A 40-feddan residential compound.',
};

async function render(found: ProjectDetail | null, slug = 'grand-view') {
  TestBed.configureTestingModule({
    imports: [ProjectDetailPage],
    providers: [
      provideRouter([]),
      {
        provide: SiteBootstrapStore,
        useValue: { showProjects: signal(false), block: () => null, linkedProject: signal(null), titleSuffix: () => '' },
      },
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ slug })) } },
      {
        provide: ProjectsApiService,
        useValue: {
          bySlug: () => (found ? of(found) : throwError(() => new Error('404'))),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(ProjectDetailPage);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('ProjectDetailPage', () => {
  it('renders the project the office published', async () => {
    const element = await render(project);
    expect(element.textContent).toContain('جراند فيو');
    expect(element.textContent).toContain('سموحة، الإسكندرية');
    expect(element.textContent).toContain('شركة جراند');
    expect(element.textContent).toContain('2027/06');
    expect(element.textContent).toContain('جاهز للتسليم');
    expect(element.textContent).toContain('كمبوند سكني');
  });

  it('falls back to the request form when the project is not published', async () => {
    const element = await render(null);
    expect(element.textContent).toContain('مش منشور عندنا');
    expect(element.textContent).not.toContain('جراند فيو');
  });

  it('says nothing about the project when there is no description', async () => {
    const element = await render({ ...project, descriptionAr: null });
    expect(element.textContent).toContain('مكتبنا مابينشرش تفاصيل زيادة');
    expect(element.textContent).not.toContain('كمبوند سكني');
  });
});
