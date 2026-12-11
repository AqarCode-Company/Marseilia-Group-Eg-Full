import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminProjectsApiService, NamedOption, ProjectAdminRow } from '@marseilia/data-access';
import { NoticeComponent, PageHeaderComponent, SelectFieldComponent, StatusBadgeComponent, projectStatusLabel as projectStatusText, verificationLabel, verificationTone } from '@marseilia/ui';
import { dateFormatHint, formatDateForDisplay, parseDateInput } from '../../core/date-field';

interface Draft {
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  locationId: string;
  developerId: string;
  deliveryDate: string;
  status: string;
  verificationStatus: string;
}

/**
 * The project catalogue, edited here instead of in a migration.
 *
 * There is no image field on purpose: the group's marks are theirs, and whether and how the office
 * may show them is a question for the owner, not something this screen decides. The slug is the
 * address of the published page, so it is chosen once and never edited.
 */
@Component({
  selector: 'marseilia-projects-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SelectFieldComponent, FormsModule, PageHeaderComponent, StatusBadgeComponent, NoticeComponent],
  templateUrl: './projects-admin.page.html',
})
export class ProjectsAdminPage {
  private readonly api = inject(AdminProjectsApiService);

  readonly rows = signal<ProjectAdminRow[]>([]);
  readonly options = signal<{ locations: NamedOption[]; developers: NamedOption[] }>({
    locations: [],
    developers: [],
  });
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);
  readonly creating = signal(false);
  readonly editing = signal<number | null>(null);
  readonly drafts = signal<Record<number, Draft>>({});

  readonly newSlug = signal('');
  readonly newNameAr = signal('');
  readonly newStatus = signal('unverified');
  readonly newVerification = signal('Unverified');
  readonly projectStatusOptions = computed(() =>
    this.projectStatuses.map((code) => ({ value: code, label: projectStatusText(code) })),
  );
  readonly verificationOptions = computed(() =>
    this.verificationStatuses.map((code) => ({ value: code, label: verificationLabel(code) })),
  );
  readonly locationOptions = computed(() =>
    this.options().locations.map((loc) => ({ value: String(loc.id), label: this.locationLabel(loc) })),
  );
  readonly developerOptions = computed(() =>
    this.options().developers.map((dev) => ({ value: String(dev.id), label: this.locationLabel(dev) })),
  );

  readonly projectStatuses = ['planned', 'under_construction', 'ready', 'unverified'];
  readonly verificationStatuses = [
    'Confirmed',
    'Probable',
    'Possible',
    'Observed',
    'Unverified',
    'NotPublished'];

  readonly createHint = computed(() => {
    const slug = this.newSlug().trim();
    if (!slug) return null;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
      return 'العنوان اللاتيني حروف إنجليزي صغيرة وأرقام وشرطات بس.';
    if (!this.newNameAr().trim()) return 'اسم المشروع بالعربي مطلوب.';
    if (this.rows().some((row) => row.slug === slug)) return 'العنوان اللاتيني ده مستخدم بالفعل.';
    return null;
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list().subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.drafts.set({});
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل المشروعات.');
      },
    });
    this.api.options().subscribe({
      next: (options) => this.options.set(options),
      error: () => this.options.set({ locations: [], developers: [] }),
    });
  }

  toggleCreate(): void {
    this.creating.set(!this.creating());
  }

  toggleEditor(id: number): void {
    this.editing.set(this.editing() === id ? null : id);
  }

  draftOf(row: ProjectAdminRow): Draft {
    return this.drafts()[row.id] ?? this.baseline(row);
  }

  /** The row as it stands on the server, which is what an unsaved edit is measured against. */
  private baseline(row: ProjectAdminRow): Draft {
    return {
      nameAr: row.nameAr,
      nameEn: row.nameEn ?? '',
      descriptionAr: row.descriptionAr ?? '',
      descriptionEn: row.descriptionEn ?? '',
      locationId: row.locationId === null ? '' : String(row.locationId),
      developerId: row.developerId === null ? '' : String(row.developerId),
      deliveryDate: formatDateForDisplay(row.deliveryDate),
      status: row.status,
      verificationStatus: row.verificationStatus,
    };
  }

  setDraft(row: ProjectAdminRow, patch: Partial<Draft>): void {
    this.drafts.update((drafts) => ({ ...drafts, [row.id]: { ...this.draftOf(row), ...patch } }));
  }

  isDirty(row: ProjectAdminRow): boolean {
    const draft = this.drafts()[row.id];
    if (!draft) return false;
    const current = this.baseline(row);
    return (Object.keys(draft) as (keyof Draft)[]).some((key) => draft[key] !== current[key]);
  }

  create(): void {
    if (this.createHint()) return;
    this.busyId.set(-1);
    this.api
      .create({
        slug: this.newSlug().trim(),
        nameAr: this.newNameAr().trim(),
        nameEn: null,
        descriptionAr: null,
        descriptionEn: null,
        locationId: null,
        developerId: null,
        deliveryDate: null,
        status: this.newStatus(),
        verificationStatus: this.newVerification(),
      })
      .subscribe({
        next: (row) => {
          this.busyId.set(null);
          this.creating.set(false);
          this.newSlug.set('');
          this.newNameAr.set('');
          this.newStatus.set('unverified');
          this.newVerification.set('Unverified');
          this.notice.set(`اتضاف المشروع ${row.nameAr} كمسودة.`);
          this.load();
        },
        error: (error: { message?: string }) => {
          this.busyId.set(null);
          this.error.set(error.message ?? 'تعذر إضافة المشروع.');
        },
      });
  }

  save(row: ProjectAdminRow): void {
    if (this.dateError(row)) return;
    const draft = this.draftOf(row);
    this.busyId.set(row.id);
    this.api
      .update({
        id: row.id,
        nameAr: draft.nameAr,
        nameEn: this.blank(draft.nameEn),
        descriptionAr: this.blank(draft.descriptionAr),
        descriptionEn: this.blank(draft.descriptionEn),
        locationId: draft.locationId ? Number(draft.locationId) : null,
        developerId: draft.developerId ? Number(draft.developerId) : null,
        deliveryDate: draft.deliveryDate.trim() ? parseDateInput(draft.deliveryDate) : null,
        status: draft.status,
        verificationStatus: draft.verificationStatus,
      })
      .subscribe({
        next: (updated) => {
          this.busyId.set(null);
          this.notice.set(`اتحفظ المشروع ${updated.nameAr}.`);
          this.load();
        },
        error: (error: { message?: string }) => {
          this.busyId.set(null);
          this.error.set(error.message ?? 'تعذر الحفظ.');
        },
      });
  }

  setPublished(row: ProjectAdminRow, published: boolean): void {
    this.busyId.set(row.id);
    this.api.setPublished(row.id, published).subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.notice.set(
          published
            ? `اتنشر المشروع ${updated.nameAr}.`
            : `اتسحب المشروع ${updated.nameAr} من الموقع.`,
        );
        this.load();
      },
      error: (error: { message?: string }) => {
        this.busyId.set(null);
        this.error.set(error.message ?? 'تعذر تغيير حالة النشر.');
      },
    });
  }

  private blank(value: string): string | null {
    return value.trim().length ? value.trim() : null;
  }

  /** The wording and the tone both come from the shared status vocabulary, not from this page. */
  readonly projectStatusLabel = projectStatusText;
  readonly statusLabel = verificationLabel;
  readonly tone = verificationTone;

  readonly headerNote =
    'المشروعات اللي بتظهر في الكتالوج. المشروع غير منشور لحد ما تكون حالة التحقق مؤكدة أو مرجحة، وسحب أي مشروع منشور مسموح دايماً.';

  /** The shape this field wants, which is the dashboard's language, not the browser's. */
  readonly dateHint = dateFormatHint;

  /**
   * A date that cannot be read is refused here, before it reaches the API as a wrong day: the
   * field's order belongs to the language, so 30/06 in an English dashboard is not a date.
   */
  dateError(row: ProjectAdminRow): string | null {
    const typed = this.draftOf(row).deliveryDate;
    if (!typed.trim()) return null;
    if (parseDateInput(typed)) return null;
    return `التاريخ مش مقروء. اكتبه بالشكل ${dateFormatHint()}، أو سيبه فاضي.`;
  }

  locationLabel(option: NamedOption): string {
    return option.nameEn ? `${option.nameAr} (${option.nameEn})` : option.nameAr;
  }
}
