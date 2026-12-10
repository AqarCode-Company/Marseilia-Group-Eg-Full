import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminBranchesApiService, BranchAdminRow } from '@marseilia/data-access';
import { NoticeComponent, PageHeaderComponent, SelectFieldComponent, StatusBadgeComponent, verificationLabel, verificationTone } from '@marseilia/ui';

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
  imports: [SelectFieldComponent, FormsModule, PageHeaderComponent, StatusBadgeComponent, NoticeComponent],
  templateUrl: './branches-admin.page.html',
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
  readonly kindOptions = [
    { value: 'corporate', label: 'فرع تابع لمرسيليا جروب' },
    { value: 'own_office', label: 'مكتب تابع' },
  ];
  readonly statusOptions = computed(() =>
    this.statuses.map((code) => ({ value: code, label: verificationLabel(code) })),
  );

  readonly statuses = [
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

  /** The wording and the tone both come from the shared status vocabulary, not from this page. */
  readonly statusLabel = verificationLabel;
  readonly tone = verificationTone;

  readonly headerNote =
    'العناوين اللي بتظهر في صفحة الاتصال. الفرع غير منشور لحد ما تكون حالة التحقق مؤكدة أو مرجحة، وسحب أي فرع منشور مسموح دايماً.';

  kindLabel(kind: string): string {
    return kind === 'own_office' ? 'مكتب تابع' : 'فرع تابع لمرسيليا جروب';
  }
}
