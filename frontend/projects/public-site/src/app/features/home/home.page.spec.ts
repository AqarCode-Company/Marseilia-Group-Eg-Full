import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { PropertiesApiService } from '@marseilia/data-access';
import { of } from 'rxjs';
import { SeoService } from '../../shared/seo.service';
import { HomePage } from './home.page';

/**
 * The office card's third block, which used to print the office's activity under a label about a
 * linked project. The label and the sentence have to match, and the linked project gets its own row.
 */

function storeStub(linkedProjectAr: string | null) {
  const value = <T>(v: T) => () => v;
  const base: Record<string, unknown> = {
    siteName: value('مرسيليا'),
    titleSuffix: value('| مرسيليا'),
    identity: value({ categoryAr: 'مستشار عقارات' }),
    contact: value({ whatsApp: '01066675512', plusCode: 'X5GC+Q8F' }),
    phone: value('01066675512'),
    hotline: value('19071'),
    landline: value('0402253301'),
    hours: value('الأحد – الخميس'),
    addressFull: value('١٠ شارع شكري القواتلي'),
    relation: value('فرع تابع لمرسيليا جروب'),
    linkedProject: value(linkedProjectAr),
    groupWebsite: value('https://marseilia.com/'),
    groupExperience: value(null),
    groupFamilies: value(null),
    groupProjectsCount: value(null),
    flags: value({ showProjects: false }),
    showProjects: value(false),
    blockTitle: () => null,
    block: () => null,
  };
  return new Proxy(base, { get: (target, key) => (key in target ? target[key as string] : value(null)) });
}

async function render(linkedProjectAr: string | null) {
  TestBed.configureTestingModule({
    imports: [HomePage],
    providers: [
      provideRouter([]),
      { provide: SiteBootstrapStore, useValue: storeStub(linkedProjectAr) },
      {
        provide: PropertiesApiService,
        useValue: { search: () => of({ items: [], page: 1, pageSize: 6, totalCount: 0, totalPages: 0 }) },
      },
      // The page only tells the SEO service what it is; any method name it calls is a no-op here.
      { provide: SeoService, useValue: new Proxy({}, { get: () => () => undefined }) },
    ],
  });
  const fixture = TestBed.createComponent(HomePage);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

function cardText(element: HTMLElement, eyebrow: string): string {
  const card = [...element.querySelectorAll('article')].find(
    (article) => article.querySelector('.eyebrow')?.textContent?.trim() === eyebrow,
  );
  if (!card) throw new Error(`no card headed ${eyebrow}`);
  return card.textContent ?? '';
}

describe('HomePage office cards', () => {
  it('heads the office activity card with its own label and prints the office sentence', async () => {
    const element = await render(null);
    const text = cardText(element, 'نشاط المكتب');
    expect(text).toContain('بيع وتأجير ووساطة عقارية.');
    expect(element.textContent).not.toContain('المشروع المرتبط');
  });

  it('gives the linked project its own row instead of the activity label', async () => {
    const element = await render('كمباوند المحلة جراند فيو');
    expect(element.textContent).toContain('المشروع المرتبط');
    expect(element.textContent).toContain('كمباوند المحلة جراند فيو');
    const text = cardText(element, 'نشاط المكتب');
    expect(text).toContain('بيع وتأجير ووساطة عقارية.');
  });

  it('names the contact card as contact, not as talk', async () => {
    const element = await render(null);
    expect(element.textContent).toContain('تواصل مباشر');
    expect(element.textContent).not.toContain('الكلام المباشر');
  });
});
