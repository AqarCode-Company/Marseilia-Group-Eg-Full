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
  templateUrl: './news-editor.page.html',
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
