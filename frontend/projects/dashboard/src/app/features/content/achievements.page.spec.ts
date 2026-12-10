import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService } from '@marseilia/data-access';
import { AchievementsPage } from './achievements.page';

/**
 * The achievements screen. The order is the server's answer, not the screen's arithmetic: a move
 * replaces the list with what came back. A refused publish keeps its reason on screen, because a
 * refusal here means the item would have gone live without its source or its image right.
 */
function item(id: number, sortOrder: number, isPublished = false) {
  return {
    id,
    slug: `item-${id}`,
    nameAr: `إنجاز ${id}`,
    nameEn: null,
    kind: 'project',
    locationLineAr: null,
    descriptionAr: null,
    sourceUrl: 'https://marseilia.com/',
    imageUrl: null,
    imageRightsNote: null,
    sortOrder,
    isPublished,
    verificationStatus: 'Confirmed',
    lastVerifiedAtUtc: null,
    updatedAtUtc: '2026-12-09T00:00:00Z',
    rowVersion: 'AAAA',
    projectId: null,
    projectNameAr: null,
  };
}

function setup(options: { rejectWith?: { message: string } } = {}) {
  const moved: { id: number; moveUp: boolean }[] = [];
  const rows = [item(1, 1, true), item(2, 2), item(3, 3)];

  const api = {
    adminAchievements: vi.fn(() => of(rows)),
    setAchievementPublished: vi.fn((id: number, isPublished: boolean) =>
      options.rejectWith
        ? throwError(() => options.rejectWith)
        : of({ ...item(id, 2), isPublished }),
    ),
    moveAchievement: vi.fn((id: number, moveUp: boolean) => {
      moved.push({ id, moveUp });
      return of([item(2, 1), item(1, 2), item(3, 3)]);
    }),
  };

  TestBed.configureTestingModule({
    imports: [AchievementsPage],
    providers: [{ provide: AdminApiService, useValue: api }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(AchievementsPage);
  fixture.detectChanges();
  return { fixture, api, moved };
}

describe('the achievements screen', () => {
  it('lists every item and counts the published ones', () => {
    const { fixture } = setup();
    const page = fixture.componentInstance;

    expect(page.items()).toHaveLength(3);
    expect(page.published()).toBe(1);
  });

  it('takes the new order from the server after a move', () => {
    const { fixture, moved } = setup();
    const page = fixture.componentInstance;

    page.move(page.items()[0], false);

    expect(moved[0]).toEqual({ id: 1, moveUp: false });
    expect(page.items().map((row) => row.id)).toEqual([2, 1, 3]);
  });

  it('keeps a refused publish on screen instead of showing the item as live', () => {
    const { fixture } = setup({ rejectWith: { message: 'الصورة محتاجة ملاحظة بحق استخدامها قبل النشر' } });
    const page = fixture.componentInstance;

    page.toggle(page.items()[1]);

    expect(page.error()).toBe('الصورة محتاجة ملاحظة بحق استخدامها قبل النشر');
    expect(page.items()[1].isPublished).toBe(false);
    expect(page.busy()).toBeNull();
  });

  it('draws every row as a card below a laptop, with the actions on it', () => {
    const { fixture } = setup();
    const element: HTMLElement = fixture.nativeElement;
    const cards = [...element.querySelectorAll('ul > li')];

    expect(cards).toHaveLength(3);
    const first = cards[0];
    expect(first.textContent).toContain('إنجاز 1');
    expect(first.textContent).toContain('منشور');
    expect(first.textContent).toContain('مؤكد');
    expect(first.querySelector('a[href="/content/achievements/1/edit"]')).not.toBeNull();
    expect(first.textContent).toContain('اسحب من الموقع');
    expect(cards[1].textContent).toContain('انشر');
  });
});
