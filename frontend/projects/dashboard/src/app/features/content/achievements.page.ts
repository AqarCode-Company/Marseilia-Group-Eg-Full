import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { ACHIEVEMENT_KIND_LABELS, AdminAchievement } from '@marseilia/models';
import {
  IconComponent,
  NoticeComponent,
  PageHeaderComponent,
  StatusBadgeComponent,
  verificationLabel,
} from '@marseilia/ui';
import { formatDateTime, formatNumber } from '@marseilia/util';

/**
 * The achievements section as the office manages it: every item, drafts included, in the order the
 * public page draws them. Publishing is the server's decision, and so is the order: a move sends one
 * place and the response is the whole list, so the screen never guesses the new arrangement.
 */
@Component({
  selector: 'marseilia-achievements',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeaderComponent, StatusBadgeComponent, NoticeComponent, IconComponent],
  templateUrl: './achievements.page.html',
})
export class AchievementsPage {
  private readonly api = inject(AdminApiService);

  readonly items = signal<AdminAchievement[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busy = signal<number | null>(null);

  readonly published = computed(() => this.items().filter((item) => item.isPublished).length);
  readonly n = (value: number) => formatNumber(value);
  readonly when = (value: string) => formatDateTime(value);
  /** The kind in Arabic; a code the table does not know is named as another achievement. */
  readonly kindLabel = (kind: string) => ACHIEVEMENT_KIND_LABELS[kind] ?? 'أخرى';
  readonly statusLabel = verificationLabel;

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.adminAchievements().subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل الإنجازات.');
      },
    });
  }

  toggle(item: AdminAchievement): void {
    this.busy.set(item.id);
    this.error.set(null);
    this.notice.set(null);
    this.api.setAchievementPublished(item.id, !item.isPublished, item.rowVersion).subscribe({
      next: (updated) => {
        this.busy.set(null);
        this.items.update((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
        this.notice.set(updated.isPublished ? 'الإنجاز اتنشر.' : 'الإنجاز اتسحب من الموقع.');
      },
      error: (error: { message?: string }) => {
        this.busy.set(null);
        this.error.set(error.message ?? 'تعذر تغيير حالة النشر.');
      },
    });
  }

  move(item: AdminAchievement, moveUp: boolean): void {
    this.busy.set(item.id);
    this.error.set(null);
    this.notice.set(null);
    this.api.moveAchievement(item.id, moveUp).subscribe({
      next: (rows) => {
        this.busy.set(null);
        this.items.set(rows);
      },
      error: (error: { message?: string }) => {
        this.busy.set(null);
        this.error.set(error.message ?? 'تعذر تغيير الترتيب.');
      },
    });
  }
}
