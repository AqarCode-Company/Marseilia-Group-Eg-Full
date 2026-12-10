import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ContentApiService, ContentBlockRow } from '@marseilia/data-access';
import { ContentBlocksPage } from './content-blocks.page';

const ROWS: ContentBlockRow[] = [
  {
    id: 1,
    key: 'services.sale',
    locale: 'ar',
    title: null,
    bodyHtml: '<h2>بيع عقار</h2>',
    isPublished: true,
    verificationStatus: 'Confirmed',
    updatedAtUtc: '2026-12-09T10:00:00Z',
  },
  {
    id: 2,
    key: 'about.intro',
    locale: 'ar',
    title: null,
    bodyHtml: '<p>نص</p>',
    isPublished: true,
    verificationStatus: 'Unverified',
    updatedAtUtc: '2026-12-09T10:00:00Z',
  },
  {
    id: 3,
    key: 'about.intro',
    locale: 'en',
    title: null,
    bodyHtml: '<p>text</p>',
    isPublished: true,
    verificationStatus: 'Unverified',
    updatedAtUtc: '2026-12-09T10:00:00Z',
  },
];

function setup(rows: ContentBlockRow[] = ROWS) {
  const api = {
    list: vi.fn(() => of(rows)),
    create: vi.fn(() => of(rows[0])),
    update: vi.fn((_payload) => of(rows[0])),
    remove: vi.fn(() => of(void 0)),
  };
  TestBed.configureTestingModule({
    imports: [ContentBlocksPage],
    providers: [{ provide: ContentApiService, useValue: api }],
  });
  const fixture = TestBed.createComponent(ContentBlocksPage);
  fixture.detectChanges();
  return { fixture, page: fixture.componentInstance, api };
}

describe('ContentBlocksPage', () => {
  it('shows one page of the site at a time, and every row under its own page', () => {
    const { fixture, page } = setup();
    const element: HTMLElement = fixture.nativeElement;

    // The default tab is the home page, and no fixture row belongs to it.
    expect(element.textContent).not.toContain('services.sale');
    expect(element.textContent).toContain('مفيش بلوكات في الصفحة دي');

    page.activePage.set('services');
    fixture.detectChanges();
    expect(element.textContent).toContain('services.sale');

    page.activePage.set('about');
    fixture.detectChanges();
    expect(element.textContent).toContain('about.intro');
    expect(element.querySelectorAll('[contenteditable]')).toHaveLength(2);
  });

  it('keeps a block whose key is none of the five pages in the «أخرى» tab', () => {
    const stray = { ...ROWS[0], id: 9, key: 'legacy.footer' };
    const { fixture, page } = setup([...ROWS, stray]);
    const element: HTMLElement = fixture.nativeElement;

    page.activePage.set('other');
    fixture.detectChanges();
    expect(element.textContent).toContain('legacy.footer');
    expect(page.pageOf('legacy.footer')).toBe('other');
  });

  it('keeps the key behind a closed «المفتاح» toggle, not under the title', () => {
    const { fixture, page } = setup();
    page.activePage.set('services');
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const toggles = element.querySelectorAll('details');
    expect(toggles).toHaveLength(1);
    expect(toggles[0].open).toBe(false);
    expect(toggles[0].querySelector('summary')?.textContent?.trim()).toBe('المفتاح');
    expect(toggles[0].textContent).toContain('services.sale');
  });

  it('names the blocks with no English row by their title or page, never by key', () => {
    const { page } = setup();
    expect(page.missingEnglishNames()).toEqual(['الخدمات']);
    expect(page.missingEnglishNames().join(' ')).not.toContain('services.sale');
  });

  it('names a block without a title by the page it sits on', () => {
    const { page } = setup([{ ...ROWS[0], id: 9, key: 'group.story', title: 'قصة المجموعة' }]);
    expect(page.missingEnglishNames()).toEqual(['قصة المجموعة']);
  });

  it('sends only the row that was edited', () => {
    const { page, api } = setup();
    const row = page.rows()[0];
    page.setDraft(row, { bodyHtml: '<h2>بيع بسرعة</h2>' });
    expect(page.isDirty(row)).toBe(true);

    page.save(row);

    expect(api.update).toHaveBeenCalledTimes(1);
    expect(api.update).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, key: 'services.sale', locale: 'ar', bodyHtml: '<h2>بيع بسرعة</h2>' }),
    );
  });

  it('refuses a second row for a key and language that already has one', () => {
    const { page } = setup();
    page.setNew('key', 'services.sale');
    page.setNew('locale', 'ar');
    expect(page.createHint()).toContain('بالفعل');
  });

  it('refuses an English row before the Arabic one exists', () => {
    const { page } = setup();
    page.setNew('key', 'services.rent');
    page.setNew('locale', 'en');
    expect(page.createHint()).toContain('صف عربي');
  });

  it('keeps a long block intact through a load and a save', () => {
    const items = Array.from({ length: 10 }, (_, index) => `<li>بند رقم ${index + 1}</li>`).join('');
    const body = `<h2>مشروعات المجموعة</h2><p>المشروعات اللي المجموعة اشتغلت عليها في المحلة الكبرى وسيدي سالم، من أول التسليم لحد آخر تسليم.</p><ul>${items}</ul>`;
    const row = { ...ROWS[0], id: 5, key: 'group.projects', bodyHtml: body };
    const { page, api } = setup([row]);

    page.activePage.set('group');
    expect(page.visibleRows().map((candidate) => candidate.id)).toEqual([5]);

    page.setDraft(row, { bodyHtml: page.draftOf(row).bodyHtml });
    page.save(row);

    const sent = api.update.mock.calls[0][0];
    expect(sent.bodyHtml).toBe(body);
    expect(((sent.bodyHtml ?? '').match(/<li>/g) ?? []).length).toBe(10);
  });

  it('saves an English block with its structure and direction untouched', () => {
    const row = { ...ROWS[0], id: 6, key: 'services.rent', locale: 'en', bodyHtml: '<h3>Rent</h3><ul><li>Residential</li></ul>' };
    const { page, api } = setup([row]);

    page.activePage.set('services');
    page.setDraft(row, { bodyHtml: '<h3>Rent</h3><ul><li>Residential</li><li>Commercial</li></ul>' });
    page.save(row);

    expect(api.update.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        locale: 'en',
        bodyHtml: '<h3>Rent</h3><ul><li>Residential</li><li>Commercial</li></ul>',
      }),
    );
  });

  it('asks for a second click before deleting a row', () => {
    const { fixture, page, api } = setup();
    const row = page.rows()[1];
    page.activePage.set('about');
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const rowElement = [...element.querySelectorAll('.card')].find((card) => card.textContent?.includes('about.intro'));

    page.pendingDelete.set(row.id);
    fixture.detectChanges();
    expect(api.remove).not.toHaveBeenCalled();
    expect(rowElement?.textContent).toContain('تأكيد المسح');

    page.remove(row);
    expect(api.remove).toHaveBeenCalledWith(2);
  });

  it('names the block in the saved sentence by its own title', () => {
    const { page } = setup([{ ...ROWS[1], title: 'عن مرسيليا' }]);
    page.save(page.rows()[0]);
    expect(page.notice()).toBe('اتحفظ «عن مرسيليا».');
  });

  it('names an English row by the Arabic row title of the same block', () => {
    const { page } = setup([
      { ...ROWS[1], title: 'عن مرسيليا' },
      { ...ROWS[2], title: null },
    ]);
    page.save(page.rows()[1]);
    expect(page.notice()).toBe('اتحفظ «عن مرسيليا» (إنجليزي).');
  });

  it('leaves the key out of the sentence when the block has no title', () => {
    const { page } = setup();
    page.save(page.rows()[0]);
    expect(page.notice()).toBe('البلوك اتحفظ.');
    expect(page.notice()).not.toContain('services.sale');
  });
});
