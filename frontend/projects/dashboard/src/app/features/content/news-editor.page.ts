import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { SaveNewsPayload } from '@marseilia/models';
import { NoticeComponent, PageHeaderComponent, SelectFieldComponent, verificationLabel } from '@marseilia/ui';
import { formatDateTime } from '@marseilia/util';

/** The codes the column stores, in the order the office reads them. */
const VERIFICATION_CODES = ['Unverified', 'Confirmed', 'Probable', 'Possible', 'Observed', 'NotPublished'];

/**
 * One story, as the office writes it. The body is stored as written: the public page renders the
 * same columns the archive has, and nothing here invents a field the model does not hold.
 *
 * Two things this screen deliberately does not do. It does not guess a slug from the Arabic title,
 * because an unreadable address is worse than one the office typed. And it does not publish: a new
 * story is saved as a draft, and going live stays the list screen's action, which the server checks.
 */
@Component({
  selector: 'marseilia-news-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SelectFieldComponent, FormsModule, RouterLink, PageHeaderComponent, NoticeComponent],
  template: `
    <section class="space-y-4">
      <marseilia-page-header
        [title]="isEdit() ? 'تعديل خبر' : 'خبر جديد'"
        description="الخبر بيتحفظ مسودة. النشر قرار تاني من شاشة الأخبار، والسيرفر بيرفض نشر خبر من غير مصدر أو من غير تأكيد."
      />

      @if (error()) {
        <marseilia-notice tone="danger" [message]="error() ?? ''" />
      }

      @if (loading()) {
        <p class="card p-6 text-sm text-ink-500">بنحمّل الخبر...</p>
      } @else {
        <form class="card space-y-4 p-4" (ngSubmit)="save()">
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="space-y-1">
              <span class="text-sm text-ink-700">العنوان</span>
              <input
                class="input w-full"
                name="titleAr"
                [(ngModel)]="draft.titleAr"
                required
                minlength="8"
              />
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">العنوان بالإنجليزي (اختياري)</span>
              <input class="input w-full" name="titleEn" dir="ltr" [(ngModel)]="draft.titleEn" />
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">عنوان الرابط في العنوان (بحروف لاتينية)</span>
              <input
                class="input w-full"
                name="slug"
                dir="ltr"
                placeholder="مثال: marseilia-news"
                [(ngModel)]="draft.slug"
              />
              <span class="text-xs text-ink-500">حروف إنجليزي صغيرة وأرقام وشرطات بس.</span>
            </label>

            <label class="space-y-1">
              <span class="text-sm text-ink-700">تاريخ النشر</span>
              <input
                class="input w-full"
                name="publishedAt"
                type="datetime-local"
                [(ngModel)]="publishedAtLocal"
              />
            </label>

            <marseilia-select
              name="verification"
              label="حالة التأكيد"
              [options]="verificationOptions()"
              [(ngModel)]="draft.verificationStatus"
            />

            <label class="space-y-1">
              <span class="text-sm text-ink-700">الترتيب</span>
              <input class="input w-full" name="sortOrder" type="number" [(ngModel)]="draft.sortOrder" />
            </label>

            <label class="space-y-1 sm:col-span-2">
              <span class="text-sm text-ink-700">المصدر على موقع المجموعة</span>
              <input class="input w-full" name="sourceUrl" dir="ltr" [(ngModel)]="draft.sourceUrl" />
              <span class="text-xs text-ink-500">الخبر من غير مصدر مينفعش ينشر.</span>
            </label>

            <label class="space-y-1 sm:col-span-2">
              <span class="text-sm text-ink-700">صورة الخبر (رابط)</span>
              <input class="input w-full" name="hero" dir="ltr" [(ngModel)]="draft.heroImageUrl" />
            </label>

            <label class="space-y-1 sm:col-span-2">
              <span class="text-sm text-ink-700">المقدمة</span>
              <textarea class="input w-full" name="excerpt" rows="2" [(ngModel)]="draft.excerptAr"></textarea>
            </label>

            <label class="space-y-1 sm:col-span-2">
              <span class="text-sm text-ink-700">نص الخبر</span>
              <textarea class="input w-full" name="body" rows="10" [(ngModel)]="draft.bodyAr"></textarea>
            </label>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button type="submit" class="btn-primary" [disabled]="saving()">
              {{ saving() ? 'بنحفظ...' : 'احفظ' }}
            </button>
            <a class="btn-secondary" routerLink="/content/news">رجوع</a>
            @if (isEdit()) {
              <span class="text-xs text-ink-500">
                {{ draft.isPublished ? 'الخبر منشور دلوقتي' : 'الخبر مسودة دلوقتي' }}
              </span>
            }
          </div>

          @if (audit(); as trail) {
            <p class="text-xs text-ink-500">{{ trail }}</p>
          }
        </form>
      }
    </section>
  `,
})
export class NewsEditorPage {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly verificationCodes = VERIFICATION_CODES;
  readonly label = (code: string) => verificationLabel(code);
  readonly verificationOptions = computed(() =>
    this.verificationCodes.map((code) => ({ value: code, label: verificationLabel(code) })),
  );
  readonly when = (value: string) => formatDateTime(value);

  readonly id = signal<number | null>(null);
  readonly isEdit = () => this.id() !== null;
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly draft: SaveNewsPayload & { isPublished?: boolean } = {
    slug: '',
    titleAr: '',
    titleEn: null,
    excerptAr: null,
    bodyAr: null,
    heroImageUrl: null,
    sourceUrl: '',
    publishedAtUtc: null,
    sortOrder: 0,
    verificationStatus: 'Unverified',
    rowVersion: null,
  };

  publishedAtLocal = '';

  /** Who wrote the story and who last saved it, in the archive's own record. */
  readonly createdAtUtc = signal<string | null>(null);
  readonly createdByName = signal<string | null>(null);
  readonly updatedAtUtc = signal<string | null>(null);
  readonly updatedByName = signal<string | null>(null);

  readonly audit = computed(() => {
    if (!this.isEdit()) return null;
    const parts: string[] = [];
    if (this.createdAtUtc()) {
      parts.push(
        `أنشأه ${this.createdByName() ?? 'مستخدم محذوف'} في ${this.when(this.createdAtUtc() as string)}`,
      );
    }
    if (this.updatedAtUtc()) {
      parts.push(
        `آخر تعديل ${this.updatedByName() ?? 'مستخدم محذوف'} في ${this.when(this.updatedAtUtc() as string)}`,
      );
    }
    return parts.length === 0 ? null : parts.join(' · ');
  });

  constructor() {
    const raw = this.route.snapshot.paramMap.get('id');
    const id = raw ? Number(raw) : null;
    if (id && Number.isFinite(id)) {
      this.id.set(id);
      this.load(id);
    }
  }

  private load(id: number): void {
    this.loading.set(true);
    this.api.adminNewsItem(id).subscribe({
      next: (story) => {
        this.draft.slug = story.slug;
        this.draft.titleAr = story.titleAr;
        this.draft.titleEn = story.titleEn;
        this.draft.excerptAr = story.excerptAr;
        this.draft.bodyAr = story.bodyAr;
        this.draft.heroImageUrl = story.heroImageUrl;
        this.draft.sourceUrl = story.sourceUrl ?? '';
        this.draft.publishedAtUtc = story.publishedAtUtc;
        this.draft.sortOrder = story.sortOrder;
        this.draft.verificationStatus = story.verificationStatus;
        this.draft.rowVersion = story.rowVersion;
        this.draft.isPublished = story.isPublished;
        this.publishedAtLocal = toLocalInput(story.publishedAtUtc);
        this.createdAtUtc.set(story.createdAtUtc);
        this.createdByName.set(story.createdByName);
        this.updatedAtUtc.set(story.updatedAtUtc);
        this.updatedByName.set(story.updatedByName);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل الخبر.');
      },
    });
  }

  save(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set(null);

    const payload: SaveNewsPayload = {
      ...this.draft,
      publishedAtUtc: fromLocalInput(this.publishedAtLocal),
      titleEn: blank(this.draft.titleEn),
      excerptAr: blank(this.draft.excerptAr),
      bodyAr: blank(this.draft.bodyAr),
      heroImageUrl: blank(this.draft.heroImageUrl),
      rowVersion: this.draft.rowVersion ?? null,
    };

    const id = this.id();
    const request = id ? this.api.updateNews(id, payload) : this.api.createNews(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigate(['/content/news']);
      },
      error: (error: { message?: string }) => {
        this.saving.set(false);
        this.error.set(error.message ?? 'تعذر حفظ الخبر.');
      },
    });
  }
}

function blank(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed.length === 0 ? null : trimmed;
}

/** The stored instant as the browser's own local clock, which is what a datetime input shows. */
function toLocalInput(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** An empty field means "leave the stored date alone", not midnight in 1970. */
function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
