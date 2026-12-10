import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminApiService, AdminProjectsApiService } from '@marseilia/data-access';
import { ACHIEVEMENT_KIND_LABELS, SaveAchievementPayload } from '@marseilia/models';
import { NoticeComponent, PageHeaderComponent, verificationLabel } from '@marseilia/ui';

const VERIFICATION_CODES = ['Unverified', 'Confirmed', 'Probable', 'Possible', 'Observed', 'NotPublished'];

/**
 * One achievement, as the office writes it. The name and the descriptive line are the group's own
 * words: nothing here fills a location, a description or an image on their behalf, and an image
 * cannot be saved without the note that says where the right to show it came from.
 */
@Component({
  selector: 'marseilia-achievement-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, PageHeaderComponent, NoticeComponent],
  template: `
    <section class="space-y-4">
      <marseilia-page-header
        [title]="isEdit() ? 'تعديل إنجاز' : 'إنجاز جديد'"
        description="الإنجاز بيتحفظ مسودة. النشر قرار تاني من شاشة الإنجازات، والسيرفر بيرفض نشر إنجاز من غير مصدر أو من غير تأكيد أو بصورة من غير حق استخدام مسجل."
      />

      @if (error()) {
        <marseilia-notice tone="danger" [message]="error() ?? ''" />
      }

      @if (loading()) {
        <p class="card p-6 text-sm text-ink-500">بنحمّل الإنجاز...</p>
      } @else {
        <form class="card space-y-4 p-4" (ngSubmit)="save()">
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="space-y-1">
              <span class="text-sm text-ink-700">الاسم</span>
              <input class="input w-full" name="nameAr" [(ngModel)]="draft.nameAr" required />
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">الاسم بالإنجليزي (اختياري)</span>
              <input class="input w-full" name="nameEn" dir="ltr" [(ngModel)]="draft.nameEn" />
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">عنوان الرابط في العنوان (بحروف لاتينية)</span>
              <input class="input w-full" name="slug" dir="ltr" placeholder="مثال: mall-of-arabia" [(ngModel)]="draft.slug" />
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">النوع</span>
              <select class="input w-full" name="kind" [(ngModel)]="draft.kind">
                @for (kind of kinds; track kind) {
                  <option [value]="kind">{{ kindLabel(kind) }}</option>
                }
              </select>
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">المشروع المرتبط (لو الإنجاز مشروع)</span>
              <select class="input w-full" name="project" [(ngModel)]="draft.projectId">
                <option [ngValue]="null">بدون مشروع</option>
                @for (project of projects(); track project.id) {
                  <option [ngValue]="project.id">{{ project.nameAr }}</option>
                }
              </select>
              <span class="text-xs text-ink-500">الربط قرار بيتاخد هنا، مش من الاسم.</span>
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">سطر المكان (لو المجموعة بتكتبه)</span>
              <input class="input w-full" name="locationLine" [(ngModel)]="draft.locationLineAr" />
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">حالة التأكيد</span>
              <select class="input w-full" name="verification" [(ngModel)]="draft.verificationStatus">
                @for (code of verificationCodes; track code) {
                  <option [value]="code">{{ label(code) }}</option>
                }
              </select>
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">الترتيب</span>
              <input class="input w-full" name="sortOrder" type="number" [(ngModel)]="draft.sortOrder" />
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">رابط الصفحة على موقع المجموعة</span>
              <input class="input w-full" name="sourceUrl" dir="ltr" [(ngModel)]="draft.sourceUrl" />
            </label>

            <label class="space-y-1 sm:col-span-2">
              <span class="text-sm text-ink-700">الوصف</span>
              <textarea class="input w-full" name="description" rows="3" [(ngModel)]="draft.descriptionAr"></textarea>
            </label>

            <label class="space-y-1 sm:col-span-2">
              <span class="text-sm text-ink-700">رابط الصورة أو العلامة</span>
              <input class="input w-full" name="image" dir="ltr" [(ngModel)]="draft.imageUrl" />
            </label>

            <label class="space-y-1 sm:col-span-2">
              <span class="text-sm text-ink-700">حق استخدام الصورة</span>
              <textarea class="input w-full" name="rights" rows="2" [(ngModel)]="draft.imageRightsNote"></textarea>
              <span class="text-xs text-ink-500">لازم يتكتب قبل نشر أي إنجاز عليه صورة.</span>
            </label>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button type="submit" class="btn-primary" [disabled]="saving()">
              {{ saving() ? 'بنحفظ...' : 'احفظ' }}
            </button>
            <a class="btn-secondary" routerLink="/content/achievements">رجوع</a>
            @if (isEdit()) {
              <span class="text-xs text-ink-500">
                {{ draft.isPublished ? 'الإنجاز منشور دلوقتي' : 'الإنجاز مسودة دلوقتي' }}
              </span>
            }
          </div>
        </form>
      }
    </section>
  `,
})
export class AchievementEditorPage {
  private readonly api = inject(AdminApiService);
  private readonly projectsApi = inject(AdminProjectsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly kinds = Object.keys(ACHIEVEMENT_KIND_LABELS);
  readonly kindLabel = (kind: string) => ACHIEVEMENT_KIND_LABELS[kind] ?? 'أخرى';
  readonly verificationCodes = VERIFICATION_CODES;
  readonly label = (code: string) => verificationLabel(code);

  /** The projects the office can point an item at. Empty is normal: most items are not projects. */
  readonly projects = signal<{ id: number; nameAr: string }[]>([]);

  readonly id = signal<number | null>(null);
  readonly isEdit = () => this.id() !== null;
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly draft: SaveAchievementPayload & { isPublished?: boolean } = {
    slug: '',
    nameAr: '',
    nameEn: null,
    kind: 'project',
    locationLineAr: null,
    descriptionAr: null,
    sourceUrl: null,
    imageUrl: null,
    imageRightsNote: null,
    sortOrder: 0,
    verificationStatus: 'Unverified',
    rowVersion: null,
    projectId: null,
  };

  constructor() {
    this.projectsApi.allForAchievements().subscribe({
      next: (rows) => this.projects.set(rows.map((row) => ({ id: row.id, nameAr: row.nameAr }))),
      error: () => this.projects.set([]),
    });

    const raw = this.route.snapshot.paramMap.get('id');
    const id = raw ? Number(raw) : null;
    if (id && Number.isFinite(id)) {
      this.id.set(id);
      this.load(id);
    }
  }

  private load(id: number): void {
    this.loading.set(true);
    this.api.adminAchievement(id).subscribe({
      next: (row) => {
        this.draft.slug = row.slug;
        this.draft.nameAr = row.nameAr;
        this.draft.nameEn = row.nameEn;
        this.draft.kind = row.kind;
        this.draft.locationLineAr = row.locationLineAr;
        this.draft.descriptionAr = row.descriptionAr;
        this.draft.sourceUrl = row.sourceUrl;
        this.draft.imageUrl = row.imageUrl;
        this.draft.imageRightsNote = row.imageRightsNote;
        this.draft.sortOrder = row.sortOrder;
        this.draft.verificationStatus = row.verificationStatus;
        this.draft.rowVersion = row.rowVersion;
        this.draft.projectId = row.projectId;
        this.draft.isPublished = row.isPublished;
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل الإنجاز.');
      },
    });
  }

  save(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set(null);

    const payload: SaveAchievementPayload = {
      ...this.draft,
      nameEn: blank(this.draft.nameEn),
      locationLineAr: blank(this.draft.locationLineAr),
      descriptionAr: blank(this.draft.descriptionAr),
      sourceUrl: blank(this.draft.sourceUrl),
      imageUrl: blank(this.draft.imageUrl),
      imageRightsNote: blank(this.draft.imageRightsNote),
      rowVersion: this.draft.rowVersion ?? null,
    };

    const id = this.id();
    const request = id
      ? this.api.updateAchievement(id, payload)
      : this.api.createAchievement(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigate(['/content/achievements']);
      },
      error: (error: { message?: string }) => {
        this.saving.set(false);
        this.error.set(error.message ?? 'تعذر حفظ الإنجاز.');
      },
    });
  }
}

function blank(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed.length === 0 ? null : trimmed;
}
