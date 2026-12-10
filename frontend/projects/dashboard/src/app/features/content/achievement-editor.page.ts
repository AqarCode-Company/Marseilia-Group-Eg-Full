import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminApiService, AdminProjectsApiService } from '@marseilia/data-access';
import { ACHIEVEMENT_KIND_LABELS, SaveAchievementPayload } from '@marseilia/models';
import { NoticeComponent, PageHeaderComponent, SelectFieldComponent, verificationLabel } from '@marseilia/ui';

const VERIFICATION_CODES = ['Unverified', 'Confirmed', 'Probable', 'Possible', 'Observed', 'NotPublished'];

/**
 * One achievement, as the office writes it. The name and the descriptive line are the group's own
 * words: nothing here fills a location, a description or an image on their behalf, and an image
 * cannot be saved without the note that says where the right to show it came from.
 */
@Component({
  selector: 'marseilia-achievement-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SelectFieldComponent, FormsModule, RouterLink, PageHeaderComponent, NoticeComponent],
  templateUrl: './achievement-editor.page.html',
})
export class AchievementEditorPage {
  private readonly api = inject(AdminApiService);
  private readonly projectsApi = inject(AdminProjectsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly kinds = Object.keys(ACHIEVEMENT_KIND_LABELS);
  readonly kindLabel = (kind: string) => ACHIEVEMENT_KIND_LABELS[kind] ?? 'أخرى';
  readonly kindOptions = computed(() =>
    this.kinds.map((kind) => ({ value: kind, label: this.kindLabel(kind) })),
  );
  readonly projectOptions = computed(() =>
    this.projects().map((project) => ({ value: project.id, label: project.nameAr })),
  );
  readonly verificationOptions = computed(() =>
    this.verificationCodes.map((code) => ({ value: code, label: verificationLabel(code) })),
  );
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
