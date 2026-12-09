import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService, AdminProjectsApiService } from '@marseilia/data-access';
import { AchievementEditorPage } from './achievement-editor.page';

/**
 * The achievement editor. The project link is a decision the office makes: the picker offers the
 * projects, nothing preselects one, and an item saved without a choice stays unlinked rather than
 * being matched to a project by its name.
 */
const ITEM = {
  id: 5,
  slug: 'mall-of-arabia',
  nameAr: 'مول العرب',
  nameEn: null,
  kind: 'mall',
  locationLineAr: null,
  descriptionAr: null,
  sourceUrl: 'https://marseilia.com/',
  imageUrl: null,
  imageRightsNote: null,
  sortOrder: 2,
  isPublished: false,
  verificationStatus: 'Confirmed',
  lastVerifiedAtUtc: null,
  updatedAtUtc: '2026-12-09T00:00:00Z',
  rowVersion: 'AAAA',
  projectId: 7,
  projectNameAr: 'مشروع العرب',
};

function setup(options: { id?: string } = {}) {
  const created: { projectId: number | null }[] = [];

  const api = {
    adminAchievement: vi.fn(() => of(ITEM)),
    createAchievement: vi.fn((payload: { projectId: number | null }) => {
      created.push(payload);
      return of(ITEM);
    }),
    updateAchievement: vi.fn(() => of(ITEM)),
  };

  const projectsApi = {
    allForAchievements: vi.fn(() => of([{ id: 7, nameAr: 'مشروع العرب' }])),
  };

  TestBed.configureTestingModule({
    imports: [AchievementEditorPage],
    providers: [
      { provide: AdminApiService, useValue: api },
      { provide: AdminProjectsApiService, useValue: projectsApi },
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap(options.id ? { id: options.id } : {}) } },
      },
    ],
  });

  vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

  const fixture = TestBed.createComponent(AchievementEditorPage);
  fixture.detectChanges();
  return { fixture, api, projectsApi, created };
}

describe('the achievement editor', () => {
  it('offers the projects and leaves a new item unlinked until the office chooses', () => {
    const { fixture, projectsApi, created } = setup();
    const page = fixture.componentInstance;

    expect(projectsApi.allForAchievements).toHaveBeenCalled();
    expect(page.projects()).toHaveLength(1);
    expect(page.draft.projectId).toBeNull();

    page.draft.slug = 'new-item';
    page.draft.nameAr = 'إنجاز جديد';
    page.save();

    expect(created[0].projectId).toBeNull();
  });

  it('loads the stored link when editing an item that is a project', () => {
    const { fixture } = setup({ id: '5' });
    const page = fixture.componentInstance;

    expect(page.draft.projectId).toBe(7);
    expect(page.draft.kind).toBe('mall');
  });
});
