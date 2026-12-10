import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { AdminNewsListItem } from '@marseilia/models';
import { NoticeComponent, PageHeaderComponent, StatusBadgeComponent, verificationLabel } from '@marseilia/ui';
import { formatDate, formatDateTime, formatNumber } from '@marseilia/util';

type Filter = 'all' | 'published' | 'drafts';

/**
 * The group's news archive as the office sees it: every story, published or not, with the one
 * action that matters on each row. Publishing is the server's decision, not the screen's: a story
 * with no source or no confirmed verification comes back refused, with the reason in its own words.
 */
@Component({
  selector: 'marseilia-news-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeaderComponent, StatusBadgeComponent, NoticeComponent],
  templateUrl: './news-admin.page.html',
})
export class NewsAdminPage {
  private readonly api = inject(AdminApiService);

  readonly items = signal<AdminNewsListItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly filter = signal<Filter>('all');
  readonly busy = signal<number | null>(null);

  readonly filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'الكل' },
    { key: 'published', label: 'منشور' },
    { key: 'drafts', label: 'مسودة' }];

  readonly n = (value: number) => formatNumber(value);
  readonly date = (value: string) => formatDate(value);
  readonly when = (value: string) => formatDateTime(value);
  readonly statusLabel = verificationLabel;

  readonly visible = computed(() => {
    const all = this.items();
    switch (this.filter()) {
      case 'published':
        return all.filter((item) => item.isPublished);
      case 'drafts':
        return all.filter((item) => !item.isPublished);
      default:
        return all;
    }
  });

  count(filter: Filter): number {
    const all = this.items();
    if (filter === 'published') return all.filter((item) => item.isPublished).length;
    if (filter === 'drafts') return all.filter((item) => !item.isPublished).length;
    return all.length;
  }

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.adminNews().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل الأخبار.');
      },
    });
  }

  /** Reloads the rows without touching the banners, so a refusal keeps its reason on screen. */
  private refresh(): void {
    this.api.adminNews().subscribe({
      next: (items) => this.items.set(items),
      error: () => void 0,
    });
  }

  toggle(item: AdminNewsListItem): void {
    this.busy.set(item.id);
    this.error.set(null);
    this.notice.set(null);
    this.api.setNewsPublished(item.id, !item.isPublished, item.rowVersion).subscribe({
      next: (updated) => {
        this.busy.set(null);
        this.items.update((items) => items.map((row) => (row.id === updated.id ? updated : row)));
        this.notice.set(updated.isPublished ? 'الخبر اتنشر.' : 'الخبر اتسحب من الموقع.');
      },
      error: (error: { message?: string }) => {
        this.busy.set(null);
        this.error.set(error.message ?? 'تعذر تغيير حالة الخبر.');
        // A refusal leaves the row as it was; a conflict means someone else moved it, so the
        // truthful list is the one on the server. The reload must not clear the reason we just
        // put on screen, which is the whole message the office needs.
        this.refresh();
      },
    });
  }
}
