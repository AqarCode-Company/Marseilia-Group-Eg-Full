import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminProjectsApiService, NamedOption, ProjectAdminRow } from '@marseilia/data-access';
import { dateFormatHint, formatDateForDisplay, parseDateInput } from '../../core/date-field';

interface Draft {
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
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
  imports: [FormsModule],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">المشاريع</h1>
          <p class="text-sm text-ink-600">
            المشاريع اللي بتظهر في الكتالوج. المشروع مش بيتنشر غير لما تكون حالة التحقق مؤكدة أو
            مرجحة، وسحب أي مشروع منشور مسموح دايماً.
          </p>
        </div>
        <button type="button" class="btn-primary" (click)="toggleCreate()">
          {{ creating() ? 'إلغاء' : 'مشروع جديد' }}
        </button>
      </header>

      @if (error()) {
        <div
          class="card flex flex-wrap items-center justify-between gap-3 border-s-4 border-s-danger-700 p-3"
        >
          <p class="text-sm text-danger-700">{{ error() }}</p>
          <button type="button" class="btn-secondary" (click)="load()">جرّب تاني</button>
        </div>
      }
      @if (notice()) {
        <p class="card border-s-4 border-s-success-600 p-3 text-sm text-ink-800">{{ notice() }}</p>
      }

      @if (creating()) {
        <div class="card space-y-3 p-4">
          <p class="text-sm font-semibold text-ink-900">مشروع جديد</p>
          <div class="grid gap-2 sm:grid-cols-2">
            <input
              class="field text-sm"
              dir="ltr"
              placeholder="grand-view"
              [ngModel]="newSlug()"
              (ngModelChange)="newSlug.set($event)"
              aria-label="العنوان اللاتيني للمشروع"
            />
            <input
              class="field text-sm"
              placeholder="اسم المشروع بالعربي"
              [ngModel]="newNameAr()"
              (ngModelChange)="newNameAr.set($event)"
              aria-label="اسم المشروع بالعربي"
            />
            <select
              class="field text-sm"
              [ngModel]="newStatus()"
              (ngModelChange)="newStatus.set($event)"
              aria-label="حالة المشروع"
            >
              @for (option of projectStatuses; track option) {
                <option [value]="option">{{ projectStatusLabel(option) }}</option>
              }
            </select>
            <select
              class="field text-sm"
              [ngModel]="newVerification()"
              (ngModelChange)="newVerification.set($event)"
              aria-label="حالة التحقق"
            >
              @for (option of verificationStatuses; track option) {
                <option [value]="option">{{ statusLabel(option) }}</option>
              }
            </select>
          </div>
          @if (createHint()) {
            <p class="text-xs text-warning-700">{{ createHint() }}</p>
          }
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="btn-primary"
              [disabled]="!!createHint() || busyId() === -1"
              (click)="create()"
            >
              {{ busyId() === -1 ? 'بنضيف...' : 'أضف المشروع' }}
            </button>
            <p class="text-xs text-ink-500">المنطقة والمطور وتاريخ التسليم يتحددوا بعد الإضافة.</p>
          </div>
        </div>
      }

      @if (loading()) {
        <div class="card space-y-2 p-4">
          @for (row of [1, 2, 3]; track row) {
            <div class="h-16 animate-pulse rounded-sm bg-ink-100"></div>
          }
        </div>
      } @else if (rows().length === 0) {
        <div class="card p-8 text-center text-sm text-ink-600">مفيش مشاريع لسه.</div>
      } @else {
        <div class="space-y-2">
          @for (row of rows(); track row.id) {
            <div class="card p-3">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="font-display text-base font-bold text-ink-900">{{ row.nameAr }}</p>
                  <p class="font-mono text-xs text-ink-500" dir="ltr">{{ row.slug }}</p>
                  <p class="text-xs text-ink-600">
                    {{ row.locationNameAr ?? 'منطقة مش محددة' }} ·
                    {{ row.developerNameAr ?? 'مطور مش محدد' }} ·
                    {{ projectStatusLabel(row.status) }}
                  </p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="badge" [class]="statusClass(row.verificationStatus)">{{
                    statusLabel(row.verificationStatus)
                  }}</span>
                  <span
                    class="badge"
                    [class]="
                      row.isPublished ? 'bg-success-50 text-success-600' : 'bg-ink-100 text-ink-600'
                    "
                  >
                    {{ row.isPublished ? 'منشور' : 'مسودة' }}
                  </span>
                  <button type="button" class="btn-ghost" (click)="toggleEditor(row.id)">
                    {{ editing() === row.id ? 'إغلاق' : 'تعديل' }}
                  </button>
                  <button
                    type="button"
                    class="btn-secondary"
                    [disabled]="
                      busyId() === row.id ||
                      (!row.isPublished && row.verificationStatus === 'Unverified')
                    "
                    [attr.title]="
                      !row.isPublished && row.verificationStatus === 'Unverified'
                        ? 'مشروع غير مؤكد مينفعش ينشر'
                        : null
                    "
                    (click)="setPublished(row, !row.isPublished)"
                  >
                    {{ row.isPublished ? 'اسحب النشر' : 'انشر' }}
                  </button>
                </div>
              </div>

              @if (editing() === row.id) {
                <div class="mt-3 grid gap-2 border-t border-line pt-3 sm:grid-cols-2">
                  <input
                    class="field text-sm"
                    placeholder="الاسم بالعربي"
                    [ngModel]="draftOf(row).nameAr"
                    (ngModelChange)="setDraft(row, { nameAr: $event })"
                    [attr.aria-label]="'اسم ' + row.nameAr"
                  />
                  <input
                    class="field text-sm"
                    dir="ltr"
                    placeholder="Name in English"
                    [ngModel]="draftOf(row).nameEn"
                    (ngModelChange)="setDraft(row, { nameEn: $event })"
                    [attr.aria-label]="'الاسم الإنجليزي لـ ' + row.nameAr"
                  />
                  <textarea
                    class="field text-sm sm:col-span-2"
                    rows="2"
                    placeholder="وصف المشروع"
                    [ngModel]="draftOf(row).descriptionAr"
                    (ngModelChange)="setDraft(row, { descriptionAr: $event })"
                    [attr.aria-label]="'وصف ' + row.nameAr"
                  ></textarea>
                  <select
                    class="field text-sm"
                    [ngModel]="draftOf(row).locationId"
                    (ngModelChange)="setDraft(row, { locationId: $event })"
                    [attr.aria-label]="'منطقة ' + row.nameAr"
                  >
                    <option value="">من غير منطقة</option>
                    @for (location of options().locations; track location.id) {
                      <option [value]="location.id">{{ locationLabel(location) }}</option>
                    }
                  </select>
                  <select
                    class="field text-sm"
                    [ngModel]="draftOf(row).developerId"
                    (ngModelChange)="setDraft(row, { developerId: $event })"
                    [attr.aria-label]="'مطور ' + row.nameAr"
                  >
                    <option value="">من غير مطور</option>
                    @for (developer of options().developers; track developer.id) {
                      <option [value]="developer.id">{{ locationLabel(developer) }}</option>
                    }
                  </select>
                  <input
                    class="field text-sm"
                    dir="ltr"
                    type="text"
                    inputmode="numeric"
                    autocomplete="off"
                    [placeholder]="dateHint()"
                    [ngModel]="draftOf(row).deliveryDate"
                    (ngModelChange)="setDraft(row, { deliveryDate: $event })"
                    [attr.aria-label]="'تاريخ التسليم لـ ' + row.nameAr"
                  />
                  <select
                    class="field text-sm"
                    [ngModel]="draftOf(row).status"
                    (ngModelChange)="setDraft(row, { status: $event })"
                    [attr.aria-label]="'حالة ' + row.nameAr"
                  >
                    @for (option of projectStatuses; track option) {
                      <option [value]="option">{{ projectStatusLabel(option) }}</option>
                    }
                  </select>
                  <select
                    class="field text-sm sm:col-span-2"
                    [ngModel]="draftOf(row).verificationStatus"
                    (ngModelChange)="setDraft(row, { verificationStatus: $event })"
                    [attr.aria-label]="'حالة التحقق لـ ' + row.nameAr"
                  >
                    @for (option of verificationStatuses; track option) {
                      <option [value]="option">{{ statusLabel(option) }}</option>
                    }
                  </select>
                  <div class="flex flex-wrap items-center gap-2 sm:col-span-2">
                    @if (dateError(row)) {
                      <p class="text-xs text-warning-700">{{ dateError(row) }}</p>
                    }
                    @if (isDirty(row)) {
                      <span class="text-xs text-warning-700">تعديل مش محفوظ</span>
                    }
                    <button
                      type="button"
                      class="btn-primary ms-auto"
                      [disabled]="!isDirty(row) || busyId() === row.id"
                      (click)="save(row)"
                    >
                      {{ busyId() === row.id ? 'بنحفظ...' : 'حفظ' }}
                    </button>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      }
    </section>
  `,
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

  readonly projectStatuses = ['planned', 'under_construction', 'ready', 'unverified'];
  readonly verificationStatuses = [
    'Confirmed',
    'Probable',
    'Possible',
    'Observed',
    'Unverified',
    'NotPublished',
  ];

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
        this.error.set(error.message ?? 'تعذر تحميل المشاريع.');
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

  projectStatusLabel(code: string): string {
    const labels: Record<string, string> = {
      planned: 'مخطط',
      under_construction: 'تحت الإنشاء',
      ready: 'جاهز',
      unverified: 'غير مؤكد',
    };
    return labels[code] ?? code;
  }

  statusLabel(code: string): string {
    const labels: Record<string, string> = {
      Confirmed: 'مؤكد',
      Probable: 'مرجح',
      Possible: 'محتمل',
      Observed: 'ملاحظ',
      Unverified: 'غير مؤكد',
      NotPublished: 'مش بيتنشر',
    };
    return labels[code] ?? code;
  }

  statusClass(code: string): string {
    const classes: Record<string, string> = {
      Confirmed: 'bg-success-50 text-success-600',
      Probable: 'bg-success-50 text-success-600',
      Possible: 'bg-warning-50 text-warning-700',
      Observed: 'bg-warning-50 text-warning-700',
      Unverified: 'bg-ink-100 text-ink-600',
      NotPublished: 'bg-ink-100 text-ink-600',
    };
    return classes[code] ?? 'bg-ink-100 text-ink-600';
  }
}
