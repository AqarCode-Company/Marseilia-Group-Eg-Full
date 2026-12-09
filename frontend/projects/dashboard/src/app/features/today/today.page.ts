import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { FollowUpItem } from '@marseilia/models';
import { formatDate, relativeArabic } from '@marseilia/util';

@Component({
  selector: 'marseilia-today',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="space-y-6">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">متابعة اليوم</h1>
          <p class="text-sm text-ink-600">{{ today }}</p>
        </div>
        <div class="flex gap-2">
          <a routerLink="/crm/inquiries" class="btn-secondary">الطلبات الجديدة</a>
          <a routerLink="/properties/new" class="btn-primary">أضف عقار</a>
        </div>
      </header>

      <div class="grid gap-4 sm:grid-cols-3">
        <div class="card p-5">
          <p class="text-sm text-ink-600">متابعات متأخرة</p>
          <p class="mt-1 font-display text-2xl font-bold text-danger-700"><bdi class="numeric">{{ overdue() }}</bdi></p>
        </div>
        <div class="card p-5">
          <p class="text-sm text-ink-600">متابعات مستحقة اليوم</p>
          <p class="mt-1 font-display text-2xl font-bold text-ink-900"><bdi class="numeric">{{ todayCount() }}</bdi></p>
        </div>
        <div class="card p-5">
          <p class="text-sm text-ink-600">إجمالي القائمة</p>
          <p class="mt-1 font-display text-2xl font-bold text-ink-900"><bdi class="numeric">{{ items().length }}</bdi></p>
        </div>
      </div>

      @if (error()) {
        <p class="card p-4 text-sm text-danger-700">{{ error() }}</p>
      }

      <div class="card overflow-x-auto">
        <table class="table-dense w-full">
          <thead class="bg-ink-50 text-ink-600">
            <tr>
              <th scope="col">العميل</th>
              <th scope="col">الموبايل</th>
              <th scope="col">المطلوب</th>
              <th scope="col">الاستحقاق</th>
              <th scope="col">المسؤول</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="5" class="py-8 text-center text-sm text-ink-500">بنجيب قائمة المتابعة...</td></tr>
            } @else if (items().length === 0) {
              <tr><td colspan="5" class="py-8 text-center text-sm text-ink-500">مفيش متابعات مستحقة. القائمة فاضية لسبب.</td></tr>
            } @else {
              @for (item of items(); track item.leadId + '-' + item.dueAtUtc) {
                <tr [class.bg-danger-50]="item.isOverdue">
                  <td>
                    @if (item.leadId > 0) {
                      <a [routerLink]="['/crm', item.leadId]" class="font-medium text-brand-800 hover:underline">{{ item.contactName }}</a>
                    } @else {
                      {{ item.contactName }}
                    }
                  </td>
                  <td><bdi class="numeric" dir="ltr">{{ item.phone }}</bdi></td>
                  <td>{{ item.taskTitle ?? item.taskType ?? '-' }}</td>
                  <td>
                    <span [class.text-danger-700]="item.isOverdue">{{ due(item.dueAtUtc) }}</span>
                  </td>
                  <td>{{ item.assignedAgentName ?? 'غير مسند' }}</td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TodayPage {
  private readonly api = inject(AdminApiService);
  readonly today = formatDate(new Date());
  readonly items = signal<FollowUpItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly overdue = computed(() => this.items().filter((i) => i.isOverdue).length);
  readonly todayCount = computed(() => this.items().filter((i) => !i.isOverdue).length);
  readonly due = (value: string) => relativeArabic(value);

  constructor() {
    this.api.followUps(1).subscribe({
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
}
