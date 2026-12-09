import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SettingsApiService, SettingRow, SettingUpdate } from '@marseilia/data-access';
import { formatNumber } from '@marseilia/util';

/**
 * Settings are how an unconfirmed fact gets corrected without a deploy, so the value and
 * its verification status are edited together: nobody can publish a fact without saying
 * how sure they are. Only the rows that changed are sent.
 *
 * Users, roles, locations and the audit log have no admin endpoints yet; this screen does not
 * pretend otherwise. Content blocks do have one (#21) and are edited on their own screen, since a
 * paragraph needs a language row and a body, not a single value.
 */
@Component({
  selector: 'marseilia-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">الإعدادات</h1>
          <p class="text-sm text-ink-600">
            القيم اللي بتغذي الموقع: الشعار، بيانات التواصل، والمحتوى. كل قيمة ليها حالة تحقق، والقيم غير المؤكدة
            مش بتتنشر.
          </p>
        </div>
        <button type="button" class="btn-primary" [disabled]="saving() || changed().length === 0" (click)="save()">
          {{ saving() ? 'بنحفظ...' : 'حفظ التعديلات (' + changed().length + ')' }}
        </button>
      </header>

      @if (error()) {
        <div class="card flex flex-wrap items-center justify-between gap-3 border-s-4 border-s-danger-700 p-3">
          <p class="text-sm text-danger-700">{{ error() }}</p>
          <button type="button" class="btn-secondary" (click)="load()">جرّب تاني</button>
        </div>
      }
      @if (notice()) {
        <p class="card border-s-4 border-s-success-600 p-3 text-sm text-ink-800">{{ notice() }}</p>
      }

      <div class="flex flex-wrap gap-2">
        @for (group of groups(); track group) {
          <button type="button" class="chip" [class.chip-active]="activeGroup() === group" (click)="setGroup(group)">
            {{ groupLabel(group) }} (<bdi class="numeric">{{ n(countIn(group)) }}</bdi>)
          </button>
        }
      </div>

      @if (loading()) {
        <div class="card space-y-2 p-4">
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="h-12 animate-pulse rounded-sm bg-ink-100"></div>
          }
        </div>
      } @else if (visible().length === 0) {
        <div class="card p-8 text-center text-sm text-ink-600">مفيش إعدادات في المجموعة دي.</div>
      } @else {
        <div class="space-y-2">
          @for (row of visible(); track row.key) {
            <div class="card p-3">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="font-mono text-xs text-ink-500" dir="ltr">{{ row.key }}</p>
                  @if (row.descriptionAr) {
                    <p class="text-xs text-ink-600">{{ row.descriptionAr }}</p>
                  }
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="badge" [class]="statusClass(row.verificationStatus)">
                    {{ statusLabel(row.verificationStatus) }}
                  </span>
                  <span class="badge" [class]="row.isPublic ? 'bg-success-50 text-success-600' : 'bg-ink-100 text-ink-600'">
                    {{ row.isPublic ? 'بيتنشر' : 'داخلي' }}
                  </span>
                </div>
              </div>

              <div class="mt-2 grid gap-2 sm:grid-cols-[1fr_11rem]">
                @if (isLong(row)) {
                  <textarea
                    class="field text-sm"
                    rows="3"
                    [ngModel]="valueOf(row.key)"
                    (ngModelChange)="setValue(row.key, $event)"
                    [attr.aria-label]="row.key"
                  ></textarea>
                } @else {
                  <input
                    class="field text-sm"
                    [dir]="isLatin(row) ? 'ltr' : 'rtl'"
                    [ngModel]="valueOf(row.key)"
                    (ngModelChange)="setValue(row.key, $event)"
                    [attr.aria-label]="row.key"
                  />
                }
                <select
                  class="field text-sm"
                  [ngModel]="statusOf(row)"
                  (ngModelChange)="setStatus(row.key, $event)"
                  [attr.aria-label]="'حالة التحقق لـ ' + row.key"
                >
                  @for (option of statuses; track option) {
                    <option [value]="option">{{ statusLabel(option) }}</option>
                  }
                </select>
              </div>
              @if (isDirty(row)) {
                <p class="mt-1 text-xs text-warning-700">فيه تعديل مش محفوظ على السطر ده.</p>
              }
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class SettingsPage {
  private readonly api = inject(SettingsApiService);

  readonly rows = signal<SettingRow[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly activeGroup = signal('all');

  /** Draft values keyed by setting key: only these are sent on save. */
  readonly drafts = signal<Record<string, { value: string | null; verificationStatus: string }>>({});

  readonly statuses = ['Confirmed', 'Probable', 'Possible', 'Observed', 'Unverified', 'NotPublished'];
  readonly n = (value: number) => formatNumber(value);

  readonly groups = computed(() => ['all', ...new Set(this.rows().map((row) => row.groupName))]);

  readonly visible = computed(() => {
    const group = this.activeGroup();
    return group === 'all' ? this.rows() : this.rows().filter((row) => row.groupName === group);
  });

  readonly changed = computed<SettingUpdate[]>(() => {
    const drafts = this.drafts();
    return Object.entries(drafts).map(([key, draft]) => ({
      key,
      value: draft.value,
      verificationStatus: draft.verificationStatus,
    }));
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
        this.error.set(error.message ?? 'تعذر تحميل الإعدادات.');
      },
    });
  }

  setGroup(group: string): void {
    this.activeGroup.set(group);
  }

  countIn(group: string): number {
    return group === 'all' ? this.rows().length : this.rows().filter((row) => row.groupName === group).length;
  }

  groupLabel(group: string): string {
    const labels: Record<string, string> = {
      all: 'الكل',
      identity: 'الهوية',
      contact: 'التواصل',
      branding: 'الهوية البصرية',
      seo: 'محركات البحث',
      flags: 'خصائص الموقع',
      media: 'الصور',
    };
    return labels[group] ?? group;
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
    switch (code) {
      case 'Confirmed':
        return 'bg-success-50 text-success-600';
      case 'Probable':
      case 'Possible':
      case 'Observed':
        return 'bg-warning-50 text-warning-700';
      case 'NotPublished':
        return 'bg-ink-100 text-ink-600';
      default:
        return 'bg-danger-50 text-danger-700';
    }
  }

  /** A URL, a phone number or a code reads left to right even on an Arabic page. */
  isLatin(row: SettingRow): boolean {
    return ['url', 'phone', 'email', 'color', 'number', 'boolean', 'json'].includes(row.valueType);
  }

  isLong(row: SettingRow): boolean {
    return (row.value?.length ?? 0) > 80 || row.valueType === 'html' || row.valueType === 'json';
  }

  valueOf(key: string): string {
    const draft = this.drafts()[key];
    if (draft) return draft.value ?? '';
    return this.rows().find((row) => row.key === key)?.value ?? '';
  }

  statusOf(row: SettingRow): string {
    return this.drafts()[row.key]?.verificationStatus ?? row.verificationStatus;
  }

  setValue(key: string, value: string): void {
    this.patchDraft(key, { value });
  }

  setStatus(key: string, verificationStatus: string): void {
    this.patchDraft(key, { verificationStatus });
  }

  isDirty(row: SettingRow): boolean {
    return this.drafts()[row.key] !== undefined;
  }

  save(): void {
    const items = this.changed();
    if (items.length === 0) return;

    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);
    this.api.update(items).subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.drafts.set({});
        this.saving.set(false);
        this.notice.set('الإعدادات اتحفظت، والموقع هيعرض القيم الجديدة بعد إعادة تحميل الصفحة.');
      },
      error: (error: { message?: string }) => {
        this.saving.set(false);
        this.error.set(error.message ?? 'تعذر حفظ الإعدادات.');
      },
    });
  }

  /** A draft starts from the row's current values, so one field can change alone. */
  private patchDraft(key: string, patch: Partial<{ value: string | null; verificationStatus: string }>): void {
    const row = this.rows().find((entry) => entry.key === key);
    if (!row) return;

    this.drafts.update((drafts) => {
      const current = drafts[key] ?? { value: row.value, verificationStatus: row.verificationStatus };
      const next = { ...current, ...patch };
      const unchanged = next.value === row.value && next.verificationStatus === row.verificationStatus;
      const copy = { ...drafts };
      if (unchanged) delete copy[key];
      else copy[key] = next;
      return copy;
    });
  }
}
