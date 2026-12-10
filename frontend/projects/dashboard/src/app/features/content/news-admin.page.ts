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
  template: `
    <section class="space-y-4">
      <marseilia-page-header
        title="الأخبار"
        description="كل خبر في الموقع، والمنشور بس هو اللي بيظهر للزوار. الخبر من غير مصدر أو من غير تأكيد مينفعش ينشر."
      />

      @if (error()) {
        <marseilia-notice tone="danger" [message]="error() ?? ''">
          <button type="button" class="btn-secondary" (click)="load()">جرّب تاني</button>
        </marseilia-notice>
      }
      @if (notice()) {
        <marseilia-notice tone="success" [message]="notice() ?? ''" />
      }

      <div class="flex flex-wrap items-center gap-2">
        <a class="btn-primary" routerLink="/content/news/new">خبر جديد</a>
        @for (option of filters; track option.key) {
          <button
            type="button"
            class="chip"
            [class.chip-active]="filter() === option.key"
            (click)="filter.set(option.key)"
          >
            {{ option.label }} ({{ n(count(option.key)) }})
          </button>
        }
      </div>

      <div class="card hidden overflow-x-auto lg:block">
        <table class="table-dense w-full">
          <thead class="bg-ink-50 text-ink-600">
            <tr>
              <th scope="col">تاريخ النشر</th>
              <th scope="col">الخبر</th>
              <th scope="col">الحالة</th>
              <th scope="col">التأكيد</th>
              <th scope="col">المصدر</th>
              <th scope="col">آخر تعديل</th>
              <th scope="col">إجراء</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="7" class="py-8 text-center text-sm text-ink-500">بنجيب الأخبار...</td>
              </tr>
            } @else if (visible().length === 0) {
              <tr>
                <td colspan="7" class="py-8 text-center text-sm text-ink-500">
                  مفيش أخبار في الجزء ده.
                </td>
              </tr>
            } @else {
              @for (item of visible(); track item.id) {
                <tr>
                  <td class="whitespace-nowrap text-xs text-ink-600">
                    {{ date(item.publishedAtUtc) }}
                  </td>
                  <td class="max-w-64">
                    <a
                      class="block truncate text-sm font-medium text-ink-900 hover:underline"
                      [routerLink]="['/content/news', item.id, 'edit']"
                      >{{ item.titleAr }}</a
                    >
                    @if (item.excerptAr) {
                      <p class="truncate text-xs text-ink-500">{{ item.excerptAr }}</p>
                    }
                  </td>
                  <td>
                    <marseilia-status-badge
                      [label]="item.isPublished ? 'منشور' : 'مسودة'"
                      [tone]="item.isPublished ? 'success' : 'neutral'"
                    />
                  </td>
                  <td class="text-xs text-ink-600">{{ statusLabel(item.verificationStatus) }}</td>
                  <td class="max-w-40">
                    @if (item.sourceUrl) {
                      <a
                        class="block truncate text-xs text-brand-800 hover:underline"
                        [href]="item.sourceUrl"
                        [title]="item.sourceUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        >افتح المصدر</a
                      >
                    } @else {
                      <span class="text-xs text-danger-700">مفيش مصدر</span>
                    }
                  </td>
                  <td class="text-xs text-ink-500">
                    {{ when(item.updatedAtUtc) }}
                  </td>
                  <td>
                    <button
                      type="button"
                      class="btn-secondary min-h-8 px-2 text-xs"
                      [disabled]="busy() === item.id"
                      (click)="toggle(item)"
                    >
                      {{ item.isPublished ? 'اسحب من الموقع' : 'انشر' }}
                    </button>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <!-- Below a laptop the table loses its action column off the edge, so the same rows are cards
           that keep the way into the editor and the publish button on screen. -->
      <ul class="space-y-2 lg:hidden">
        @if (loading()) {
          <li class="card p-4 text-center text-sm text-ink-500">بنجيب الأخبار...</li>
        } @else if (visible().length === 0) {
          <li class="card p-4 text-center text-sm text-ink-500">مفيش أخبار في الجزء ده.</li>
        } @else {
          @for (item of visible(); track item.id) {
            <li class="card space-y-2 p-3">
              <div class="flex items-start justify-between gap-2">
                <a
                  class="text-sm font-medium text-ink-900 hover:underline"
                  [routerLink]="['/content/news', item.id, 'edit']"
                  >{{ item.titleAr }}</a
                >
                <marseilia-status-badge
                  [label]="item.isPublished ? 'منشور' : 'مسودة'"
                  [tone]="item.isPublished ? 'success' : 'neutral'"
                />
              </div>
              @if (item.excerptAr) {
                <p class="text-xs text-ink-500">{{ item.excerptAr }}</p>
              }
              <p class="text-xs text-ink-600">
                {{ date(item.publishedAtUtc) }} · {{ statusLabel(item.verificationStatus) }}
                @if (item.sourceUrl) {
                  ·
                  <a
                    class="text-brand-800 hover:underline"
                    [href]="item.sourceUrl"
                    [title]="item.sourceUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    >افتح المصدر</a
                  >
                } @else {
                  · <span class="text-danger-700">مفيش مصدر</span>
                }
              </p>
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  class="btn-secondary min-h-8 px-2 text-xs"
                  [disabled]="busy() === item.id"
                  (click)="toggle(item)"
                >
                  {{ item.isPublished ? 'اسحب من الموقع' : 'انشر' }}
                </button>
                <a class="btn-secondary min-h-8 px-2 text-xs" [routerLink]="['/content/news', item.id, 'edit']"
                  >تعديل</a
                >
              </div>
            </li>
          }
        }
      </ul>
    </section>
  `,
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
