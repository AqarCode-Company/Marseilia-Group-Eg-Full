import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';
import { AdminApiService } from '@marseilia/data-access';
import { NewsAdminPage } from './news-admin.page';

/**
 * The office's news screen. Publishing is the server's call: a story with no source comes back
 * refused with its reason, and the screen has to show that reason instead of claiming the story
 * went live. The row version travels with the request so two people cannot publish over each other.
 */
function story(id: number, isPublished: boolean) {
  return {
    id,
    slug: `story-${id}`,
    titleAr: `خبر رقم ${id}`,
    titleEn: null,
    excerptAr: null,
    sourceUrl: 'https://marseilia.com/ar/news/',
    publishedAtUtc: '2024-11-10T11:28:13+02:00',
    isPublished,
    sortOrder: 0,
    verificationStatus: 'Confirmed',
    updatedAtUtc: '2026-12-09T00:00:00Z',
    rowVersion: 'AAAA',
  };
}

function setup(options: { rejectWith?: { message: string } } = {}) {
  const calls: { id: number; isPublished: boolean; rowVersion: string }[] = [];
  const items = [story(1, true), story(2, false)];

  const api = {
    adminNews: vi.fn(() => of(items)),
    setNewsPublished: vi.fn((id: number, isPublished: boolean, rowVersion: string) => {
      calls.push({ id, isPublished, rowVersion });
      return options.rejectWith
        ? throwError(() => options.rejectWith)
        : of({ ...story(id, isPublished), rowVersion: 'BBBB' });
    }),
  };

  TestBed.configureTestingModule({
    imports: [NewsAdminPage],
    providers: [{ provide: AdminApiService, useValue: api }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(NewsAdminPage);
  fixture.detectChanges();
  return { fixture, api, calls };
}

describe('the news screen', () => {
  it('shows drafts beside published stories and counts each', () => {
    const { fixture } = setup();
    const page = fixture.componentInstance;

    expect(page.items()).toHaveLength(2);
    expect(page.count('published')).toBe(1);
    expect(page.count('drafts')).toBe(1);

    page.filter.set('drafts');
    fixture.detectChanges();
    expect(page.visible().map((item) => item.id)).toEqual([2]);
  });

  it('publishes with the row version it read, and shows the row as published', () => {
    const { fixture, calls } = setup();
    const page = fixture.componentInstance;

    page.toggle(page.items()[1]);
    fixture.detectChanges();

    expect(calls).toEqual([{ id: 2, isPublished: true, rowVersion: 'AAAA' }]);
    expect(page.items()[1].isPublished).toBe(true);
    expect(page.notice()).toContain('اتنشر');
  });

  it('shows the server reason when a story cannot be published', () => {
    const { fixture } = setup({ rejectWith: { message: 'الخبر لازم يكون معاه مصدره المنشور' } });
    const page = fixture.componentInstance;

    page.toggle(page.items()[1]);
    fixture.detectChanges();

    expect(page.error()).toContain('الخبر لازم يكون معاه مصدره المنشور');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('الخبر لازم يكون معاه مصدره المنشور');
  });
});
