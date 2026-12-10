import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ContentApiService, ContentBlockRow } from '@marseilia/data-access';
import { NoticeComponent, PageHeaderComponent, StatusBadgeComponent, verificationLabel, verificationTone } from '@marseilia/ui';

interface Draft {
  title: string | null;
  bodyHtml: string | null;
  isPublished: boolean;
  verificationStatus: string;
}

/**
 * The owner's own paragraphs, editable without a deploy. A block is one row per key and
 * language: Arabic is the source, English is optional and falls back to Arabic on the site when
 * empty. Editing is per row and only the row you touched is sent, so two people editing two
 * paragraphs do not overwrite each other.
 */
@Component({
  selector: 'marseilia-content-blocks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, PageHeaderComponent, StatusBadgeComponent, NoticeComponent],
  template: `
    <section class="space-y-4">
      <marseilia-page-header title="محتوى الموقع" [description]="headerNote">
        <button type="button" class="btn-primary" (click)="creating.set(!creating())">
          {{ creating() ? 'إلغاء' : 'بلوك جديد' }}
        </button>
      </marseilia-page-header>

      @if (error()) {
        <marseilia-notice tone="danger" [message]="error() ?? ''">
          <button type="button" class="btn-secondary" (click)="load()">جرّب تاني</button>
        </marseilia-notice>
      }
      @if (notice()) {
        <marseilia-notice tone="success" [message]="notice() ?? ''" />
      }

      @if (creating()) {
        <div class="card space-y-3 p-4">
          <p class="text-sm font-semibold text-ink-900">بلوك جديد</p>
          <div class="grid gap-2 sm:grid-cols-[1fr_8rem]">
            <input
              class="field text-sm"
              dir="ltr"
              placeholder="مثال: services.sale"
              [ngModel]="draftNew().key"
              (ngModelChange)="setNew('key', $event)"
              aria-label="مفتاح البلوك"
            />
            <select
              class="field text-sm"
              [ngModel]="draftNew().locale"
              (ngModelChange)="setNew('locale', $event)"
              aria-label="اللغة"
            >
              <option value="ar">عربي</option>
              <option value="en">إنجليزي</option>
            </select>
          </div>
          <input
            class="field text-sm"
            placeholder="العنوان (اختياري)"
            [ngModel]="draftNew().title"
            (ngModelChange)="setNew('title', $event)"
            aria-label="العنوان"
          />
          <textarea
            class="field text-sm"
            rows="3"
            placeholder="النص"
            [ngModel]="draftNew().bodyHtml"
            (ngModelChange)="setNew('bodyHtml', $event)"
            aria-label="النص"
          ></textarea>
          <div class="flex flex-wrap items-center gap-2">
            <select
              class="field text-sm sm:w-40"
              [ngModel]="draftNew().verificationStatus"
              (ngModelChange)="setNew('verificationStatus', $event)"
              aria-label="حالة التحقق"
            >
              @for (option of statuses; track option) {
                <option [value]="option">{{ statusLabel(option) }}</option>
              }
            </select>
            <label class="flex items-center gap-2 text-sm text-ink-700">
              <input
                type="checkbox"
                [ngModel]="draftNew().isPublished"
                (ngModelChange)="setNew('isPublished', $event)"
              />
              بيتنشر
            </label>
            <button type="button" class="btn-primary" [disabled]="!canCreate()" (click)="create()">
              أضف البلوك
            </button>
          </div>
          @if (createHint()) {
            <p class="text-xs text-warning-700">{{ createHint() }}</p>
          }
        </div>
      }

      @if (loading()) {
        <div class="card space-y-2 p-4">
          @for (row of [1, 2, 3, 4]; track row) {
            <div class="h-12 animate-pulse rounded-sm bg-ink-100"></div>
          }
        </div>
      } @else if (rows().length === 0) {
        <div class="card p-8 text-center text-sm text-ink-600">
          مفيش بلوكات لسه. ابدأ ببلوك جديد.
        </div>
      } @else {
        @if (missingEnglish().length) {
          <p class="card border-s-4 border-s-warning-700 p-3 text-sm text-ink-800">
            مفاتيح من غير صف إنجليزي، فالموقع بيعرض العربي في النسخة الإنجليزية:
            <span class="font-mono text-xs" dir="ltr">{{ missingEnglish().join(', ') }}</span>
          </p>
        }

        <div class="space-y-2">
          @for (row of rows(); track row.id) {
            <div class="card p-3">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-ink-900">{{ rowHeading(row) }}</p>
                  <p class="mt-0.5 font-mono text-xs text-ink-500" dir="ltr">{{ row.key }}</p>
                  <p class="text-xs text-ink-600">{{ row.locale === 'en' ? 'إنجليزي' : 'عربي' }}</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <marseilia-status-badge
                    [label]="statusLabel(draftOf(row).verificationStatus)"
                    [tone]="tone(draftOf(row).verificationStatus)"
                  />
                  <marseilia-status-badge
                    [label]="draftOf(row).isPublished ? 'بيتنشر' : 'مسودة'"
                    [tone]="draftOf(row).isPublished ? 'success' : 'neutral'"
                  />
                </div>
              </div>

              <div class="mt-2 space-y-2">
                <input
                  class="field text-sm"
                  [dir]="row.locale === 'en' ? 'ltr' : 'rtl'"
                  placeholder="العنوان"
                  [ngModel]="draftOf(row).title"
                  (ngModelChange)="setDraft(row, { title: $event })"
                  [attr.aria-label]="'عنوان ' + rowHeading(row)"
                />
                <textarea
                  class="field text-sm"
                  rows="3"
                  [dir]="row.locale === 'en' ? 'ltr' : 'rtl'"
                  [ngModel]="draftOf(row).bodyHtml"
                  (ngModelChange)="setDraft(row, { bodyHtml: $event })"
                  [attr.aria-label]="'نص ' + rowHeading(row)"
                ></textarea>
              </div>

              <div class="mt-2 flex flex-wrap items-center gap-2">
                <select
                  class="field text-sm sm:w-40"
                  [ngModel]="draftOf(row).verificationStatus"
                  (ngModelChange)="setDraft(row, { verificationStatus: $event })"
                  [attr.aria-label]="'حالة التحقق لـ ' + rowHeading(row)"
                >
                  @for (option of statuses; track option) {
                    <option [value]="option">{{ statusLabel(option) }}</option>
                  }
                </select>
                <label class="flex items-center gap-2 text-sm text-ink-700">
                  <input
                    type="checkbox"
                    [ngModel]="draftOf(row).isPublished"
                    (ngModelChange)="setDraft(row, { isPublished: $event })"
                  />
                  بيتنشر
                </label>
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
                @if (pendingDelete() === row.id) {
                  <button
                    type="button"
                    class="btn-primary bg-danger-700"
                    [disabled]="busyId() === row.id"
                    (click)="remove(row)"
                  >
                    تأكيد المسح
                  </button>
                  <button type="button" class="btn-ghost" (click)="pendingDelete.set(null)">
                    إلغاء
                  </button>
                } @else {
                  <button
                    type="button"
                    class="btn-ghost text-danger-700"
                    [disabled]="busyId() === row.id"
                    (click)="pendingDelete.set(row.id)"
                  >
                    امسح
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class ContentBlocksPage {
  private readonly api = inject(ContentApiService);

  /** The wording and the tone both come from the shared status vocabulary, not from this page. */
  readonly statusLabel = verificationLabel;
  readonly tone = verificationTone;

  readonly headerNote =
    'الفقرات اللي بتظهر في صفحات الموقع. كل بلوك ليه صف عربي (الأصل) وصف إنجليزي اختياري، وكل صف ليه حالة تحقق بتقول إحنا متأكدين من النص ده ولا لأ.';

  readonly rows = signal<ContentBlockRow[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);
  readonly creating = signal(false);
  readonly drafts = signal<Record<number, Draft>>({});
  /** Deleting a paragraph is two clicks, in the row itself, so a mis-tap cannot remove it. */
  readonly pendingDelete = signal<number | null>(null);
  readonly draftNew = signal<{
    key: string;
    locale: string;
    title: string;
    bodyHtml: string;
    isPublished: boolean;
    verificationStatus: string;
  }>({
    key: '',
    locale: 'ar',
    title: '',
    bodyHtml: '',
    isPublished: true,
    verificationStatus: 'Unverified',
  });

  readonly statuses = [
    'Confirmed',
    'Probable',
    'Possible',
    'Observed',
    'Unverified',
    'NotPublished'];

  readonly keys = computed(() => [...new Set(this.rows().map((row) => row.key))].sort());

  /** Keys that exist in Arabic only: the site shows Arabic text in the English version for these. */
  readonly missingEnglish = computed(() =>
    this.keys().filter((key) => !this.rows().some((row) => row.key === key && row.locale === 'en')),
  );

  readonly canCreate = computed(() => this.draftNew().key.trim().length > 0);

  readonly createHint = computed(() => {
    const draft = this.draftNew();
    if (!draft.key.trim()) return null;
    const sameLocale = this.rows().some(
      (row) => row.key === draft.key.trim() && row.locale === draft.locale,
    );
    if (sameLocale) return 'فيه صف باللغة دي للمفتاح ده بالفعل: عدّله بدل ما تضيف واحد جديد.';
    const needsArabic =
      draft.locale === 'en' &&
      !this.rows().some((row) => row.key === draft.key.trim() && row.locale === 'ar');
    if (needsArabic) return 'الصف الإنجليزي بيحتاج صف عربي قبله بنفس المفتاح.';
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
        this.error.set(error.message ?? 'تعذر تحميل المحتوى.');
      },
    });
  }

  /** The row as it stands, with any unsaved edit on top. */
  draftOf(row: ContentBlockRow): Draft {
    return (
      this.drafts()[row.id] ?? {
        title: row.title,
        bodyHtml: row.bodyHtml,
        isPublished: row.isPublished,
        verificationStatus: row.verificationStatus,
      }
    );
  }

  /** The block's own title is what a person reads; a block with no title says so, and the key
   * sits under it as the caption that identifies the row. */
  rowHeading(row: ContentBlockRow): string {
    const title = row.title?.trim();
    if (title) return title;
    const arabic = this.rows().find((candidate) => candidate.key === row.key && candidate.locale === 'ar');
    const shared = arabic?.title?.trim();
    return shared ? shared : 'بلوك من غير عنوان';
  }

  /**
   * What a person calls this block: its own title, else the Arabic row's title for the same key, else
   * nothing. The key is an internal name for the paragraph and never belongs in a sentence the office
   * reads; a block with no title is named by the sentence alone.
   */
  blockLabel(row: Pick<ContentBlockRow, 'key' | 'locale' | 'title'>): string | null {
    const own = row.title?.trim();
    if (own) return own;
    const arabic = this.rows().find((candidate) => candidate.key === row.key && candidate.locale === 'ar');
    const shared = arabic?.title?.trim();
    return shared ? shared : null;
  }

  /** The sentence the office reads after a save, a new block or a delete. */
  private savedNotice(row: Pick<ContentBlockRow, 'key' | 'locale' | 'title'>, verb: 'اتحفظ' | 'اتضاف' | 'اتمسح'): string {
    const label = this.blockLabel(row);
    const english = row.locale === 'en' ? ' (إنجليزي)' : '';
    if (label) return `${verb} «${label}»${english}.`;
    const generic = verb === 'اتضاف' ? 'اتضاف البلوك' : verb === 'اتحفظ' ? 'البلوك اتحفظ' : 'البلوك اتمسح';
    return `${generic}${english}.`;
  }

  isDirty(row: ContentBlockRow): boolean {
    const draft = this.drafts()[row.id];
    if (!draft) return false;
    return (
      draft.title !== row.title ||
      draft.bodyHtml !== row.bodyHtml ||
      draft.isPublished !== row.isPublished ||
      draft.verificationStatus !== row.verificationStatus
    );
  }

  setDraft(row: ContentBlockRow, patch: Partial<Draft>): void {
    this.drafts.update((drafts) => ({ ...drafts, [row.id]: { ...this.draftOf(row), ...patch } }));
  }

  setNew(
    field: 'key' | 'locale' | 'title' | 'bodyHtml' | 'isPublished' | 'verificationStatus',
    value: string | boolean,
  ): void {
    this.draftNew.update((draft) => ({ ...draft, [field]: value }));
  }

  create(): void {
    const draft = this.draftNew();
    if (!this.canCreate() || this.createHint()) return;
    this.busyId.set(-1);
    this.api
      .create({
        key: draft.key.trim(),
        locale: draft.locale,
        title: draft.title.trim() || null,
        bodyHtml: draft.bodyHtml.trim() || null,
        isPublished: draft.isPublished,
        verificationStatus: draft.verificationStatus,
      })
      .subscribe({
        next: (row) => {
          this.busyId.set(null);
          this.creating.set(false);
          this.draftNew.set({
            key: '',
            locale: 'ar',
            title: '',
            bodyHtml: '',
            isPublished: true,
            verificationStatus: 'Unverified',
          });
          this.notice.set(this.savedNotice(row, 'اتضاف'));
          this.load();
        },
        error: (error: { message?: string }) => {
          this.busyId.set(null);
          this.error.set(error.message ?? 'تعذر إضافة البلوك.');
        },
      });
  }

  save(row: ContentBlockRow): void {
    const draft = this.draftOf(row);
    this.busyId.set(row.id);
    this.api
      .update({
        id: row.id,
        key: row.key,
        locale: row.locale,
        title: draft.title,
        bodyHtml: draft.bodyHtml,
        isPublished: draft.isPublished,
        verificationStatus: draft.verificationStatus,
      })
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.notice.set(this.savedNotice({ ...row, title: draft.title }, 'اتحفظ'));
          this.load();
        },
        error: (error: { message?: string }) => {
          this.busyId.set(null);
          this.error.set(error.message ?? 'تعذر الحفظ.');
        },
      });
  }

  remove(row: ContentBlockRow): void {
    this.pendingDelete.set(null);
    this.busyId.set(row.id);
    this.api.remove(row.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.notice.set(this.savedNotice(row, 'اتمسح'));
        this.load();
      },
      error: (error: { message?: string }) => {
        this.busyId.set(null);
        this.error.set(error.message ?? 'تعذر المسح.');
      },
    });
  }
}
