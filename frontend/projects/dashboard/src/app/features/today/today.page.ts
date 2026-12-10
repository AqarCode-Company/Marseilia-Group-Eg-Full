import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { FollowUpItem, STAGE_LABELS, taskKindLabel } from '@marseilia/models';
import { NoticeComponent, PageHeaderComponent } from '@marseilia/ui';
import {
  formatDate,
  formatDateTime,
  formatEgyptianPhone,
  formatNumber,
  relativeArabic,
} from '@marseilia/util';

/**
 * The day's work: every open follow-up task due in the window, overdue ones first and
 * marked. Each row can be closed or pushed a day from here, because a list of follow-ups
 * you cannot act on is a list you stop opening.
 */
@Component({
  selector: 'marseilia-today',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeaderComponent, NoticeComponent],
  templateUrl: './today.page.html',
})
export class TodayPage {

  /** Task kinds reach the template through this field: a module-scope function is not visible there. */
  readonly taskKindLabel = taskKindLabel;
  private readonly api = inject(AdminApiService);

  readonly today = formatDate(new Date());
  readonly items = signal<FollowUpItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);
  readonly days = signal(1);

  readonly windows = [
    { days: 1, label: 'اليوم' },
    { days: 7, label: '٧ أيام' },
    { days: 30, label: '٣٠ يوم' }];

  readonly overdue = computed(() => this.items().filter((item) => item.isOverdue));
  readonly upcoming = computed(() => this.items().filter((item) => !item.isOverdue));
  readonly n = (value: number) => formatNumber(value);
  readonly phone = (value: string) => formatEgyptianPhone(value);
  readonly stage = (code: string) => STAGE_LABELS[code as keyof typeof STAGE_LABELS] ?? 'مرحلة غير معروفة';
  readonly due = (value: string) => `${relativeArabic(value)} · ${formatDateTime(value)}`;
  readonly whatsapp = (phone: string) => `https://wa.me/${phone.replace(/[^\d]/g, '')}`;

  constructor() {
    this.load();
  }

  setDays(days: number): void {
    this.days.set(days);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.followUps(this.days()).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل قائمة المتابعة.');
      },
    });
  }

  complete(item: FollowUpItem): void {
    this.run(item, () => this.api.completeTask(item.taskId, 'done'), 'المهمة اتقفلت.');
  }

  snooze(item: FollowUpItem): void {
    this.run(
      item,
      () => this.api.completeTask(item.taskId, 'snoozed', 'تأجيل من متابعة اليوم'),
      'المهمة اتأجلت يوم.',
    );
  }

  private run(
    item: FollowUpItem,
    work: () => {
      subscribe: (handlers: { next: () => void; error: (e: { message?: string }) => void }) => void;
    },
    success: string,
  ): void {
    this.busyId.set(item.taskId);
    this.error.set(null);
    this.notice.set(null);
    work().subscribe({
      next: () => {
        this.busyId.set(null);
        this.notice.set(success);
        this.load();
      },
      error: (error: { message?: string }) => {
        this.busyId.set(null);
        this.error.set(error.message ?? 'الإجراء ما تمّش. جرّب تاني.');
      },
    });
  }
}
