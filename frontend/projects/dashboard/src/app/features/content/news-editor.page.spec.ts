import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService } from '@marseilia/data-access';
import { NewsEditorPage } from './news-editor.page';

/**
 * The story editor. Three things it must not do: invent a slug from the Arabic title, publish on
 * save, or send a date the office never typed. Each of those is a quiet way to say something untrue
 * about the archive, so each one is checked here.
 */
const STORY = {
  id: 7,
  slug: 'marseilia-news-7',
  titleAr: 'خبر عن مشروع جديد',
  titleEn: null,
  excerptAr: 'مقدمة',
  bodyAr: 'نص الخبر',
  heroImageUrl: null,
  sourceUrl: 'https://marseilia.com/ar/news/',
  publishedAtUtc: '2026-11-10T09:00:00+02:00',
  isPublished: false,
  sortOrder: 3,
  verificationStatus: 'Confirmed',
  rowVersion: 'AAAA',
  createdAtUtc: '2026-11-09T09:00:00+02:00',
  createdByName: 'منى',
  updatedAtUtc: '2026-11-10T09:00:00+02:00',
  updatedByName: 'أحمد',
};

function setup(options: { id?: string; rejectWith?: { message: string } } = {}) {
  const created: unknown[] = [];
  const updated: { id: number; payload: unknown }[] = [];
  const navigated: unknown[][] = [];

  const api = {
    adminNewsItem: vi.fn(() => of(STORY)),
    createNews: vi.fn((payload: unknown) => {
      created.push(payload);
      return options.rejectWith ? throwError(() => options.rejectWith) : of(STORY);
    }),
    updateNews: vi.fn((id: number, payload: unknown) => {
      updated.push({ id, payload });
      return options.rejectWith ? throwError(() => options.rejectWith) : of(STORY);
    }),
  };

  TestBed.configureTestingModule({
    imports: [NewsEditorPage],
    providers: [
      { provide: AdminApiService, useValue: api },
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap(options.id ? { id: options.id } : {}) } },
      },
    ],
  });

  vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation((commands: readonly unknown[]) => {
    navigated.push([...commands]);
    return Promise.resolve(true);
  });

  const fixture = TestBed.createComponent(NewsEditorPage);
  fixture.detectChanges();
  return { fixture, api, created, updated, navigated };
}

describe('the news story editor', () => {
  it('opens empty for a new story and saves it as a draft', () => {
    const { fixture, created, navigated } = setup();
    const page = fixture.componentInstance;

    expect(page.isEdit()).toBe(false);

    page.draft.slug = 'marseilia-news-8';
    page.draft.titleAr = 'خبر جديد عن فرع';
    page.draft.sourceUrl = 'https://marseilia.com/ar/news/8';
    page.save();

    expect(created).toHaveLength(1);
    expect((created[0] as { publishedAtUtc: unknown }).publishedAtUtc).toBeNull();
    expect(navigated[0]).toEqual(['/content/news']);
  });

  it('loads the stored story for editing and sends its row version back', () => {
    const { fixture, updated, api } = setup({ id: '7' });
    const page = fixture.componentInstance;

    expect(api.adminNewsItem).toHaveBeenCalledWith(7);
    expect(page.isEdit()).toBe(true);
    expect(page.draft.bodyAr).toBe('نص الخبر');
    expect(page.draft.publishedAtUtc).toBe(STORY.publishedAtUtc);
    expect(page.audit()).toContain('منى');
    expect(page.audit()).toContain('أحمد');

    page.save();

    expect(updated[0].id).toBe(7);
    expect((updated[0].payload as { rowVersion: string }).rowVersion).toBe('AAAA');
  });

  it('keeps a refusal on screen instead of claiming the story was saved', () => {
    const { fixture, navigated } = setup({ id: '7', rejectWith: { message: 'الرابط مستخدم في خبر تاني' } });
    const page = fixture.componentInstance;

    page.save();

    expect(page.error()).toBe('الرابط مستخدم في خبر تاني');
    expect(page.saving()).toBe(false);
    expect(navigated).toHaveLength(0);
  });

  it('never derives a slug from the Arabic title', () => {
    const { fixture, created } = setup();
    const page = fixture.componentInstance;

    page.draft.titleAr = 'خبر عن مشروع جديد في المحلة';
    page.save();

    expect((created[0] as { slug: string }).slug).toBe('');
  });
});
