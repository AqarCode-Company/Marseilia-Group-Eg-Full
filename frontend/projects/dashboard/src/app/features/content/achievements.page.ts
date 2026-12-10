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
  template: `
    <section class="space-y-4">
      <marseilia-page-header
        title="الإنجازات"
        description="اللي بيظهر في قسم الإنجازات وترتيبه. النشر محتاج رابط الصفحة على موقع المجموعة، وتأكيد، وملاحظة حق استخدام لأي صورة."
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
        <a class="btn-primary" routerLink="/content/achievements/new">إنجاز جديد</a>
        <span class="text-xs text-ink-500">
          {{ n(items().length) }} إنجاز · {{ n(published()) }} منشور
        </span>
      </div>

      <div class="card hidden overflow-x-auto lg:block">
        <table class="table-dense w-full">
          <thead class="bg-ink-50 text-ink-600">
            <tr>
              <th scope="col">الترتيب</th>
              <th scope="col">الإنجاز</th>
              <th scope="col">النوع</th>
              <th scope="col">الحالة</th>
              <th scope="col">التأكيد</th>
              <th scope="col">المصدر</th>
              <th scope="col">الصورة</th>
              <th scope="col">آخر تعديل</th>
              <th scope="col">إجراء</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="9" class="py-8 text-center text-sm text-ink-500">بنجيب الإنجازات...</td>
              </tr>
            } @else if (items().length === 0) {
              <tr>
                <td colspan="9" class="py-8 text-center text-sm text-ink-500">مفيش إنجازات لسه.</td>
              </tr>
            } @else {
              @for (item of items(); track item.id; let first = $first; let last = $last) {
                <tr>
                  <td class="whitespace-nowrap">
                    <div class="flex items-center gap-1">
                      <button
                        type="button"
                        class="btn-secondary min-h-7 px-2 text-xs"
                        [disabled]="first || busy() === item.id"
                        (click)="move(item, true)"
                        aria-label="لأعلى"
                      >
                        <marseilia-icon name="chevron-up" size="sm" />
                      </button>
                      <button
                        type="button"
                        class="btn-secondary min-h-7 px-2 text-xs"
                        [disabled]="last || busy() === item.id"
                        (click)="move(item, false)"
                        aria-label="لأسفل"
                      >
                        <marseilia-icon name="chevron-down" size="sm" />
                      </button>
                      <span class="text-xs text-ink-500">{{ n(item.sortOrder) }}</span>
                    </div>
                  </td>
                  <td class="max-w-64">
                    <a
                      class="block truncate text-sm font-medium text-ink-900 hover:underline"
                      [routerLink]="['/content/achievements', item.id, 'edit']"
                      >{{ item.nameAr }}</a
                    >
                    @if (item.locationLineAr) {
                      <p class="truncate text-xs text-ink-500">{{ item.locationLineAr }}</p>
                    }
                    @if (item.projectNameAr) {
                      <p class="truncate text-xs text-brand-800">مشروع: {{ item.projectNameAr }}</p>
                    }
                  </td>
                  <td class="text-xs text-ink-600">{{ kindLabel(item.kind) }}</td>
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
                  <td class="text-xs">
                    @if (item.imageUrl) {
                      <span [class]="item.imageRightsNote ? 'text-ink-600' : 'text-danger-700'">
                        {{ item.imageRightsNote ? 'بحق مسجل' : 'من غير حق مسجل' }}
                      </span>
                    } @else {
                      <span class="text-ink-500">بدون صورة</span>
                    }
                  </td>
                  <td class="text-xs text-ink-500">{{ when(item.updatedAtUtc) }}</td>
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

      <!-- Below a laptop the table has nowhere to go: the columns that carry the action fall off the
           edge, so the same rows are drawn as cards that keep every action on screen. -->
      <ul class="space-y-2 lg:hidden">
        @if (loading()) {
          <li class="card p-4 text-center text-sm text-ink-500">بنجيب الإنجازات...</li>
        } @else if (items().length === 0) {
          <li class="card p-4 text-center text-sm text-ink-500">مفيش إنجازات لسه.</li>
        } @else {
          @for (item of items(); track item.id; let first = $first; let last = $last) {
            <li class="card space-y-2 p-3">
              <div class="flex items-start justify-between gap-2">
                <a
                  class="text-sm font-medium text-ink-900 hover:underline"
                  [routerLink]="['/content/achievements', item.id, 'edit']"
                  >{{ item.nameAr }}</a
                >
                <marseilia-status-badge
                  [label]="item.isPublished ? 'منشور' : 'مسودة'"
                  [tone]="item.isPublished ? 'success' : 'neutral'"
                />
              </div>
              @if (item.locationLineAr) {
                <p class="text-xs text-ink-500">{{ item.locationLineAr }}</p>
              }
              @if (item.projectNameAr) {
                <p class="text-xs text-brand-800">مشروع: {{ item.projectNameAr }}</p>
              }
              <p class="text-xs text-ink-600">
                {{ kindLabel(item.kind) }} · {{ statusLabel(item.verificationStatus) }} · الترتيب
                {{ n(item.sortOrder) }}
              </p>
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  class="btn-secondary min-h-8 px-2 text-xs"
                  [disabled]="first || busy() === item.id"
                  (click)="move(item, true)"
                  aria-label="لأعلى"
                >
                  <marseilia-icon name="chevron-up" size="sm" />
                </button>
                <button
                  type="button"
                  class="btn-secondary min-h-8 px-2 text-xs"
                  [disabled]="last || busy() === item.id"
                  (click)="move(item, false)"
                  aria-label="لأسفل"
                >
                  <marseilia-icon name="chevron-down" size="sm" />
                </button>
                <button
                  type="button"
                  class="btn-secondary min-h-8 px-2 text-xs"
                  [disabled]="busy() === item.id"
                  (click)="toggle(item)"
                >
                  {{ item.isPublished ? 'اسحب من الموقع' : 'انشر' }}
                </button>
                <a class="btn-secondary min-h-8 px-2 text-xs" [routerLink]="['/content/achievements', item.id, 'edit']"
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
