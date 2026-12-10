import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ContentApiService, ContentBlockRow } from '@marseilia/data-access';
import {
  NoticeComponent,
  PageHeaderComponent,
  RichTextComponent,
  SelectFieldComponent,
  StatusBadgeComponent,
  TabsComponent,
  sanitizeBlockHtml,
  verificationLabel,
  verificationTone,
} from '@marseilia/ui';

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
  imports: [
    SelectFieldComponent,
    FormsModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    NoticeComponent,
    TabsComponent,
    RichTextComponent,
  ],
  templateUrl: './content-blocks.page.html',
})
export class ContentBlocksPage {
  private readonly api = inject(ContentApiService);

  /** The wording and the tone both come from the shared status vocabulary, not from this page. */
  readonly statusLabel = verificationLabel;
  readonly localeOptions = [
    { value: 'ar', label: 'عربي' },
    { value: 'en', label: 'إنجليزي' },
  ];
  readonly statusOptions = computed(() =>
    this.statuses.map((code) => ({ value: code, label: verificationLabel(code) })),
  );
  readonly tone = verificationTone;

  readonly headerNote =
    'الفقرات اللي بتظهر في صفحات الموقع. كل بلوك ليه صف عربي (الأصل) وصف إنجليزي اختياري، وكل صف ليه حالة تحقق بتقول إحنا متأكدين من النص ده ولا لأ.';

  /** The site's pages, and a sixth tab so a block with an unexpected key can never disappear. */
  readonly pages = [
    { value: 'home', label: 'الرئيسية' },
    { value: 'about', label: 'عن مرسيليا' },
    { value: 'services', label: 'الخدمات' },
    { value: 'group', label: 'المجموعة' },
    { value: 'contact', label: 'التواصل' },
    { value: 'other', label: 'أخرى' },
  ];
  readonly activePage = signal('home');
  readonly newPage = signal('home');
  readonly newKeyTail = signal('');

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

  /**
   * The blocks that exist in Arabic only, named the way the office reads them: the Arabic title,
   * or the page's name when the block has no title. The key is our internal name for the row and
   * never reaches the screen.
   */
  readonly missingEnglishNames = computed(() => {
    const names = this.keys()
      .filter((key) => !this.rows().some((row) => row.key === key && row.locale === 'en'))
      .map((key) => {
        const arabic = this.rows().find((row) => row.key === key && row.locale === 'ar');
        return arabic?.title?.trim() || this.pageLabel(key);
      });
    return [...new Set(names)];
  });

  readonly visibleRows = computed(() =>
    this.rows().filter((row) => this.pageOf(row.key) === this.activePage()),
  );

  readonly canCreate = computed(() => this.draftNew().key.trim().length > 0);

  /** Which page a block belongs to, from the prefix it already carries. */
  pageOf(key: string): string {
    const prefix = key.split('.')[0];
    return this.pages.some((page) => page.value === prefix) ? prefix : 'other';
  }

  /** The page's Arabic name, for naming a block that has no title of its own. */
  pageLabel(key: string): string {
    return this.pages.find((page) => page.value === this.pageOf(key))?.label ?? 'أخرى';
  }

  setNewPage(page: string): void {
    this.newPage.set(page);
    this.syncKey();
  }

  setNewKeyTail(tail: string): void {
    this.newKeyTail.set(tail);
    this.syncKey();
  }

  private syncKey(): void {
    const tail = this.newKeyTail().trim();
    this.setNew('key', tail ? `${this.newPage()}.${tail}` : '');
  }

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

  /** The block's own title is what a person reads; a block with no title says so. The key is how
   * the office finds the row, so it stays reachable behind a closed «المفتاح» toggle rather than
   * printed under every block. */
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
        bodyHtml: sanitizeBlockHtml(draft.bodyHtml) || null,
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
          this.activePage.set(this.pageOf(row.key));
          this.newKeyTail.set('');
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
        bodyHtml: sanitizeBlockHtml(draft.bodyHtml) || null,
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
