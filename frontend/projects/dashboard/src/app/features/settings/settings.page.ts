import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NoticeComponent, PageHeaderComponent, SelectFieldComponent, StatusBadgeComponent, verificationLabel, verificationTone } from '@marseilia/ui';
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
  imports: [SelectFieldComponent, FormsModule, PageHeaderComponent, StatusBadgeComponent, NoticeComponent],
  templateUrl: './settings.page.html',
})
export class SettingsPage {
  /** The screen's one line of explanation. Long Arabic copy reads better as a field than an attribute. */
  readonly statusLabel = verificationLabel;
  readonly statusOptions = computed(() =>
    this.statuses.map((code) => ({ value: code, label: verificationLabel(code) })),
  );
  readonly tone = verificationTone;

  readonly headerNote =
    'القيم اللي بتغذي الموقع: الشعار، بيانات التواصل، والمحتوى. كل قيمة ليها حالة تحقق، والقيم غير المؤكدة مش بتتنشر.';

  private readonly api = inject(SettingsApiService);

  readonly rows = signal<SettingRow[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly activeGroup = signal('all');

  /** Draft values keyed by setting key: only these are sent on save. */
  readonly drafts = signal<Record<string, { value: string | null; verificationStatus: string }>>(
    {},
  );

  readonly statuses = [
    'Confirmed',
    'Probable',
    'Possible',
    'Observed',
    'Unverified',
    'NotPublished'];
  readonly n = (value: number) => formatNumber(value);

  readonly groups = computed(() => {
    // A group with no rows in the language shown is a tab that leads nowhere, so it is not a tab.
    const counts = new Map<string, number>();
    for (const row of this.rows()) {
      counts.set(row.groupName, (counts.get(row.groupName) ?? 0) + 1);
    }
    return ['all', ...[...counts.entries()].filter(([, n]) => n > 0).map(([group]) => group)];
  });

  readonly visible = computed(() => {
    const group = this.activeGroup();
    return group === 'all' ? this.rows() : this.rows().filter((row) => row.groupName === group);
  });

  readonly changed = computed<SettingUpdate[]>(() => {
    const drafts = this.drafts();
    return Object.entries(drafts).map(([key, draft]) => ({
      key,
      locale: this.rows().find((row) => row.key === key)?.locale,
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
        // The API returns the same key once per locale. The dashboard reads and writes in
        // Arabic, so only the Arabic rows belong on this screen; the English rows would
        // otherwise sit under the same key and fight the template track and the drafts.
        this.rows.set(rows.filter((row) => row.locale !== 'en'));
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
    return group === 'all'
      ? this.rows().length
      : this.rows().filter((row) => row.groupName === group).length;
  }

  /** The Arabic description is the name a person reads; the key is the identifier beside it. */
  rowLabel(row: SettingRow): string {
    const description = row.descriptionAr?.trim();
    return description ? description : row.key;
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
      content: 'المحتوى',
    };
    return labels[group] ?? 'مجموعة أخرى';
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
        // The endpoint answers with the rows it wrote, not the whole list. Replacing the list
        // with them left one row on screen after a save, as if the rest had gone.
        const updated = new Map(rows.map((row) => [`${row.key}:${row.locale}`, row]));
        this.rows.set(this.rows().map((row) => updated.get(`${row.key}:${row.locale}`) ?? row));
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
  private patchDraft(
    key: string,
    patch: Partial<{ value: string | null; verificationStatus: string }>,
  ): void {
    const row = this.rows().find((entry) => entry.key === key);
    if (!row) return;

    this.drafts.update((drafts) => {
      const current = drafts[key] ?? {
        value: row.value,
        verificationStatus: row.verificationStatus,
      };
      const next = { ...current, ...patch };
      const unchanged =
        next.value === row.value && next.verificationStatus === row.verificationStatus;
      const copy = { ...drafts };
      if (unchanged) delete copy[key];
      else copy[key] = next;
      return copy;
    });
  }
}
