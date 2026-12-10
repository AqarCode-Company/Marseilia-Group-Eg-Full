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
  template: `
    <div class="space-y-5">
      <marseilia-page-header title="متابعة اليوم" [description]="today">
        <a routerLink="/crm/inquiries" class="btn-secondary">الطلبات الواردة</a>
        <a routerLink="/properties/new" class="btn-primary">أضف عقار</a>
      </marseilia-page-header>

      <div class="grid gap-3 sm:grid-cols-3">
        <div class="card p-4">
          <p class="text-sm text-ink-600">متأخرة</p>
          <p class="mt-1 font-display text-2xl font-bold text-danger-700">
            <bdi class="numeric">{{ n(overdue().length) }}</bdi>
          </p>
        </div>
        <div class="card p-4">
          <p class="text-sm text-ink-600">مستحقة في المدة</p>
          <p class="mt-1 font-display text-2xl font-bold text-ink-900">
            <bdi class="numeric">{{ n(upcoming().length) }}</bdi>
          </p>
        </div>
        <div class="card p-4">
          <p class="text-sm text-ink-600">إجمالي القائمة</p>
          <p class="mt-1 font-display text-2xl font-bold text-ink-900">
            <bdi class="numeric">{{ n(items().length) }}</bdi>
          </p>
        </div>
      </div>

      <div class="card flex flex-wrap items-center gap-2 p-3">
        <span class="text-sm text-ink-600">المدة:</span>
        @for (option of windows; track option.days) {
          <button
            type="button"
            class="chip"
            [class.chip-active]="days() === option.days"
            (click)="setDays(option.days)"
          >
            {{ option.label }}
          </button>
        }
        <button
          type="button"
          class="btn-ghost ms-auto min-h-8 px-2 text-xs"
          [disabled]="loading()"
          (click)="load()"
        >
          تحديث
        </button>
      </div>

      @if (error()) {
        <marseilia-notice tone="danger" [message]="error() ?? ''">
          <button type="button" class="btn-secondary" (click)="load()">جرّب تاني</button>
        </marseilia-notice>
      }
      @if (notice()) {
        <marseilia-notice tone="success" [message]="notice() ?? ''" />
      }

      @if (loading()) {
        <div class="card space-y-2 p-4">
          @for (row of [1, 2, 3, 4]; track row) {
            <div class="h-10 animate-pulse rounded-sm bg-ink-100"></div>
          }
        </div>
      } @else if (items().length === 0) {
        <div class="card p-8 text-center">
          <p class="font-display text-lg font-bold text-ink-900">مفيش متابعات في المدة دي</p>
          <p class="mt-1 text-sm text-ink-600">
            المهام بتتولد من صفحة العميل: مكالمة، واتساب، مقابلة، أو معاينة.
          </p>
          <a routerLink="/crm" class="btn-primary mt-4">افتح قائمة العملاء</a>
        </div>
      } @else {
        <div class="card hidden overflow-x-auto md:block">
          <table class="table-dense w-full">
            <thead class="bg-ink-50 text-ink-600">
              <tr>
                <th scope="col">العميل</th>
                <th scope="col">الموبايل</th>
                <th scope="col">المطلوب</th>
                <th scope="col">المرحلة</th>
                <th scope="col">الاستحقاق</th>
                <th scope="col">المسؤول</th>
                <th scope="col">إجراء</th>
              </tr>
            </thead>
            <tbody>
              @for (item of items(); track item.taskId) {
                <tr [class.bg-danger-50]="item.isOverdue">
                  <td>
                    @if (item.leadId > 0) {
                      <a
                        [routerLink]="['/crm', item.leadId]"
                        class="font-medium text-brand-800 hover:underline"
                        >{{ item.contactName }}</a
                      >
                    } @else {
                      {{ item.contactName }}
                    }
                  </td>
                  <td>
                    <bdi class="numeric" dir="ltr">{{ phone(item.phone) }}</bdi>
                  </td>
                  <td>{{ item.taskTitle ?? taskKindLabel(item.taskType) }}</td>
                  <td class="text-xs">{{ stage(item.stage) }}</td>
                  <td>
                    <span [class.text-danger-700]="item.isOverdue">{{ due(item.dueAtUtc) }}</span>
                  </td>
                  <td class="text-xs">{{ item.assignedAgentName ?? 'غير مسند' }}</td>
                  <td class="whitespace-nowrap">
                    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <button
                        type="button"
                        class="text-xs font-semibold text-success-600 hover:underline"
                        [disabled]="busyId() === item.taskId"
                        (click)="complete(item)"
                      >
                        تم
                      </button>
                      <button
                        type="button"
                        class="text-xs font-semibold text-warning-700 hover:underline"
                        [disabled]="busyId() === item.taskId"
                        (click)="snooze(item)"
                      >
                        تأجيل يوم
                      </button>
                      @if (item.phone) {
                        <a
                          [href]="'tel:' + item.phone"
                          class="text-xs font-semibold text-brand-800 hover:underline"
                          >اتصال</a
                        >
                        <a
                          [href]="whatsapp(item.phone)"
                          target="_blank"
                          rel="noopener"
                          class="text-xs font-semibold text-brand-800 hover:underline"
                          >واتساب</a
                        >
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <ul class="space-y-3 md:hidden">
          @for (item of items(); track item.taskId) {
            <li
              class="card p-3"
              [class.border-s-4]="item.isOverdue"
              [class.border-s-danger-700]="item.isOverdue"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  @if (item.leadId > 0) {
                    <a
                      [routerLink]="['/crm', item.leadId]"
                      class="block truncate font-semibold text-brand-800"
                      >{{ item.contactName }}</a
                    >
                  } @else {
                    <p class="truncate font-semibold text-ink-900">{{ item.contactName }}</p>
                  }
                  <p class="text-xs text-ink-500">
                    <bdi class="numeric" dir="ltr">{{ phone(item.phone) }}</bdi>
                  </p>
                  <p class="mt-1 text-sm text-ink-800">
                    {{ item.taskTitle ?? taskKindLabel(item.taskType) }}
                  </p>
                </div>
                <span
                  class="badge"
                  [class]="
                    item.isOverdue ? 'bg-danger-50 text-danger-700' : 'bg-ink-100 text-ink-700'
                  "
                >
                  {{ due(item.dueAtUtc) }}
                </span>
              </div>
              <div
                class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-2"
              >
                <button
                  type="button"
                  class="text-xs font-semibold text-success-600"
                  [disabled]="busyId() === item.taskId"
                  (click)="complete(item)"
                >
                  تم
                </button>
                <button
                  type="button"
                  class="text-xs font-semibold text-warning-700"
                  [disabled]="busyId() === item.taskId"
                  (click)="snooze(item)"
                >
                  تأجيل يوم
                </button>
                @if (item.phone) {
                  <a [href]="'tel:' + item.phone" class="text-xs font-semibold text-brand-800"
                    >اتصال</a
                  >
                  <a
                    [href]="whatsapp(item.phone)"
                    target="_blank"
                    rel="noopener"
                    class="text-xs font-semibold text-brand-800"
                    >واتساب</a
                  >
                }
              </div>
            </li>
          }
        </ul>
      }
    </div>
  `,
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
