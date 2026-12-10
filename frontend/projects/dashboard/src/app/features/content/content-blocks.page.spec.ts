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
    update: vi.fn(() => of(rows[0])),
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
  it('lists every block row', () => {
    const { fixture } = setup();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('services.sale');
    expect(element.querySelectorAll('textarea')).toHaveLength(3);
  });

  it('names the keys that have no English row', () => {
    const { page } = setup();
    expect(page.missingEnglish()).toEqual(['services.sale']);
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

  it('asks for a second click before deleting a row', () => {
    const { fixture, page, api } = setup();
    const row = page.rows()[1];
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
