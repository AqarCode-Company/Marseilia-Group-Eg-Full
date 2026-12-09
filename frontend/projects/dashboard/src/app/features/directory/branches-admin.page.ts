import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminBranchesApiService, BranchAdminRow } from '@marseilia/data-access';

interface Draft {
  kind: string;
  nameAr: string;
  nameEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  phoneAlt: string;
  phoneAlt2: string;
  fax: string;
  mobile: string;
  latitude: string;
  longitude: string;
  sourceUrl: string;
  verificationStatus: string;
  sortOrder: number;
}

/**
 * The group's offices, edited here instead of in a migration.
 *
 * Two things are deliberately not editable: the slug, because it is the address of a published
 * page, and the office this site belongs to, which is not in this table at all - it is described
 * by the site's own contact settings, so a corporate switchboard can never overwrite the number a
 * customer calls.
 */
@Component({
  selector: 'marseilia-branches-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">فروع المجموعة</h1>
          <p class="text-sm text-ink-600">
            العناوين اللي بتظهر في صفحة الاتصال. الفرع مش بيتنشر غير لما تكون حالة التحقق مؤكدة أو
            مرجحة، وسحب أي فرع منشور مسموح دايماً.
          </p>
        </div>
        <button type="button" class="btn-primary" (click)="toggleCreate()">
          {{ creating() ? 'إلغاء' : 'فرع جديد' }}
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
          <p class="text-sm font-semibold text-ink-900">فرع جديد</p>
          <div class="grid gap-2 sm:grid-cols-2">
            <input
              class="field text-sm"
              dir="ltr"
              placeholder="alexandria"
              [ngModel]="newSlug()"
              (ngModelChange)="newSlug.set($event)"
              aria-label="العنوان اللاتيني للفرع"
            />
            <input
              class="field text-sm"
              placeholder="اسم الفرع بالعربي"
              [ngModel]="newNameAr()"
              (ngModelChange)="newNameAr.set($event)"
              aria-label="اسم الفرع بالعربي"
            />
            <select
              class="field text-sm"
              [ngModel]="newKind()"
              (ngModelChange)="newKind.set($event)"
              aria-label="نوع الفرع"
            >
              <option value="corporate">فرع تابع للمجموعة</option>
              <option value="own_office">مكتب تابع</option>
            </select>
            <select
              class="field text-sm"
              [ngModel]="newStatus()"
              (ngModelChange)="newStatus.set($event)"
              aria-label="حالة التحقق"
            >
              @for (option of statuses; track option) {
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
              {{ busyId() === -1 ? 'بنضيف...' : 'أضف الفرع' }}
            </button>
            <p class="text-xs text-ink-500">
              باقي الحقول (العنوان، التليفون، الإحداثيات) تتكتب بعد الإضافة.
            </p>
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
        <div class="card p-8 text-center text-sm text-ink-600">مفيش فروع لسه.</div>
      } @else {
        <div class="space-y-2">
          @for (row of rows(); track row.id) {
            <div class="card p-3">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="font-display text-base font-bold text-ink-900">{{ row.nameAr }}</p>
                  <p class="font-mono text-xs text-ink-500" dir="ltr">{{ row.slug }}</p>
                  <p class="text-xs text-ink-600">
                    {{ kindLabel(row.kind) }} · ترتيب {{ row.sortOrder }}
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
                        ? 'فرع غير مؤكد مينفعش ينشر'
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
                  <input
                    class="field text-sm"
                    placeholder="العنوان بالعربي"
                    [ngModel]="draftOf(row).addressAr"
                    (ngModelChange)="setDraft(row, { addressAr: $event })"
                    [attr.aria-label]="'عنوان ' + row.nameAr"
                  />
                  <input
                    class="field text-sm"
                    dir="ltr"
                    placeholder="Address in English"
                    [ngModel]="draftOf(row).addressEn"
                    (ngModelChange)="setDraft(row, { addressEn: $event })"
                    [attr.aria-label]="'العنوان الإنجليزي لـ ' + row.nameAr"
                  />
                  <input
                    class="field text-sm"
                    dir="ltr"
                    placeholder="التليفون"
                    [ngModel]="draftOf(row).phone"
                    (ngModelChange)="setDraft(row, { phone: $event })"
                    [attr.aria-label]="'تليفون ' + row.nameAr"
                  />
                  <input
                    class="field text-sm"
                    dir="ltr"
                    placeholder="موبايل"
                    [ngModel]="draftOf(row).mobile"
                    (ngModelChange)="setDraft(row, { mobile: $event })"
                    [attr.aria-label]="'موبايل ' + row.nameAr"
                  />
                  <input
                    class="field text-sm"
                    dir="ltr"
                    placeholder="فاكس"
                    [ngModel]="draftOf(row).fax"
                    (ngModelChange)="setDraft(row, { fax: $event })"
                    [attr.aria-label]="'فاكس ' + row.nameAr"
                  />
                  <input
                    class="field text-sm"
                    dir="ltr"
                    placeholder="رابط المصدر"
                    [ngModel]="draftOf(row).sourceUrl"
                    (ngModelChange)="setDraft(row, { sourceUrl: $event })"
                    [attr.aria-label]="'مصدر ' + row.nameAr"
                  />
                  <div class="grid grid-cols-2 gap-2">
                    <input
                      class="field text-sm"
                      dir="ltr"
                      placeholder="Latitude"
                      [ngModel]="draftOf(row).latitude"
                      (ngModelChange)="setDraft(row, { latitude: $event })"
                      [attr.aria-label]="'خط العرض ' + row.nameAr"
                    />
                    <input
                      class="field text-sm"
                      dir="ltr"
                      placeholder="Longitude"
                      [ngModel]="draftOf(row).longitude"
                      (ngModelChange)="setDraft(row, { longitude: $event })"
                      [attr.aria-label]="'خط الطول ' + row.nameAr"
                    />
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <select
                      class="field text-sm"
                      [ngModel]="draftOf(row).verificationStatus"
                      (ngModelChange)="setDraft(row, { verificationStatus: $event })"
                      [attr.aria-label]="'حالة التحقق لـ ' + row.nameAr"
                    >
                      @for (option of statuses; track option) {
                        <option [value]="option">{{ statusLabel(option) }}</option>
                      }
                    </select>
                    <input
                      class="field text-sm"
                      type="number"
                      min="0"
                      [ngModel]="draftOf(row).sortOrder"
                      (ngModelChange)="setDraft(row, { sortOrder: +$event })"
                      [attr.aria-label]="'الترتيب لـ ' + row.nameAr"
                    />
                  </div>
                  <div class="flex flex-wrap items-center gap-2 sm:col-span-2">
                    @if (dirtyHint(row)) {
                      <p class="text-xs text-warning-700">{{ dirtyHint(row) }}</p>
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
export class BranchesAdminPage {
  private readonly api = inject(AdminBranchesApiService);

  readonly rows = signal<BranchAdminRow[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);
  readonly creating = signal(false);
  readonly editing = signal<number | null>(null);
  readonly drafts = signal<Record<number, Draft>>({});

  readonly newSlug = signal('');
  readonly newNameAr = signal('');
  readonly newKind = signal('corporate');
  readonly newStatus = signal('Unverified');

  readonly statuses = [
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
    if (!this.newNameAr().trim()) return 'اسم الفرع بالعربي مطلوب.';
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
        this.error.set(error.message ?? 'تعذر تحميل الفروع.');
      },
    });
  }

  toggleCreate(): void {
    this.creating.set(!this.creating());
  }

  toggleEditor(id: number): void {
    this.editing.set(this.editing() === id ? null : id);
  }

  draftOf(row: BranchAdminRow): Draft {
    return this.drafts()[row.id] ?? this.baseline(row);
  }

  /** The row as it stands on the server, which is what an unsaved edit is measured against. */
  private baseline(row: BranchAdminRow): Draft {
    return {
      kind: row.kind,
      nameAr: row.nameAr,
      nameEn: row.nameEn ?? '',
      addressAr: row.addressAr ?? '',
      addressEn: row.addressEn ?? '',
      phone: row.phone ?? '',
      phoneAlt: row.phoneAlt ?? '',
      phoneAlt2: row.phoneAlt2 ?? '',
      fax: row.fax ?? '',
      mobile: row.mobile ?? '',
      latitude: row.latitude === null ? '' : String(row.latitude),
      longitude: row.longitude === null ? '' : String(row.longitude),
      sourceUrl: row.sourceUrl ?? '',
      verificationStatus: row.verificationStatus,
      sortOrder: row.sortOrder,
    };
  }

  setDraft(row: BranchAdminRow, patch: Partial<Draft>): void {
    this.drafts.update((drafts) => ({ ...drafts, [row.id]: { ...this.draftOf(row), ...patch } }));
  }

  isDirty(row: BranchAdminRow): boolean {
    const draft = this.drafts()[row.id];
    if (!draft) return false;
    const current = this.baseline(row);
    return (Object.keys(draft) as (keyof Draft)[]).some((key) => draft[key] !== current[key]);
  }

  /** A coordinate without its pair is a pin with no place, and the API refuses it. */
  dirtyHint(row: BranchAdminRow): string | null {
    const draft = this.draftOf(row);
    const hasLat = draft.latitude.trim().length > 0;
    const hasLng = draft.longitude.trim().length > 0;
    if (hasLat !== hasLng) return 'الإحداثيات لازم تكون خط الطول والعرض مع بعض أو مفيش خالص.';
    if (hasLat && (Number.isNaN(Number(draft.latitude)) || Number.isNaN(Number(draft.longitude)))) {
      return 'الإحداثيات أرقام بس.';
    }
    return null;
  }

  create(): void {
    if (this.createHint()) return;
    this.busyId.set(-1);
    this.api
      .create({
        slug: this.newSlug().trim(),
        kind: this.newKind(),
        nameAr: this.newNameAr().trim(),
        nameEn: null,
        addressAr: null,
        addressEn: null,
        phone: null,
        phoneAlt: null,
        phoneAlt2: null,
        fax: null,
        mobile: null,
        latitude: null,
        longitude: null,
        sourceUrl: null,
        verificationStatus: this.newStatus(),
        sortOrder: this.rows().length + 1,
      })
      .subscribe({
        next: (row) => {
          this.busyId.set(null);
          this.creating.set(false);
          this.newSlug.set('');
          this.newNameAr.set('');
          this.newKind.set('corporate');
          this.newStatus.set('Unverified');
          this.notice.set(`اتضاف الفرع ${row.nameAr} كمسودة.`);
          this.load();
        },
        error: (error: { message?: string }) => {
          this.busyId.set(null);
          this.error.set(error.message ?? 'تعذر إضافة الفرع.');
        },
      });
  }

  save(row: BranchAdminRow): void {
    if (this.dirtyHint(row)) return;
    const draft = this.draftOf(row);
    this.busyId.set(row.id);
    this.api
      .update({
        id: row.id,
        kind: draft.kind,
        nameAr: draft.nameAr,
        nameEn: this.blank(draft.nameEn),
        addressAr: this.blank(draft.addressAr),
        addressEn: this.blank(draft.addressEn),
        phone: this.blank(draft.phone),
        phoneAlt: this.blank(draft.phoneAlt),
        phoneAlt2: this.blank(draft.phoneAlt2),
        fax: this.blank(draft.fax),
        mobile: this.blank(draft.mobile),
        latitude: draft.latitude.trim() ? Number(draft.latitude) : null,
        longitude: draft.longitude.trim() ? Number(draft.longitude) : null,
        sourceUrl: this.blank(draft.sourceUrl),
        verificationStatus: draft.verificationStatus,
        sortOrder: draft.sortOrder,
      })
      .subscribe({
        next: (updated) => {
          this.busyId.set(null);
          this.notice.set(`اتحفظ الفرع ${updated.nameAr}.`);
          this.load();
        },
        error: (error: { message?: string }) => {
          this.busyId.set(null);
          this.error.set(error.message ?? 'تعذر الحفظ.');
        },
      });
  }

  setPublished(row: BranchAdminRow, published: boolean): void {
    this.busyId.set(row.id);
    this.api.setPublished(row.id, published).subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.notice.set(
          published ? `اتنشر الفرع ${updated.nameAr}.` : `اتسحب الفرع ${updated.nameAr} من الموقع.`,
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

  kindLabel(kind: string): string {
    return kind === 'own_office' ? 'مكتب تابع' : 'فرع تابع للمجموعة';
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
