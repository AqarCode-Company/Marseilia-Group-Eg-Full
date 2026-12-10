import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { LeadListItem, LeadStage, STAGE_LABELS } from '@marseilia/models';
import { formatDate, formatEgyptianPhone, formatNumber, relativeArabic } from '@marseilia/util';
import { NoticeComponent } from '@marseilia/ui';

interface Column {
  stage: LeadStage;
  label: string;
  items: LeadListItem[];
}

/**
 * The pipeline as it actually stands: open leads grouped by stage, read from the same
 * list endpoint the table uses. Drag-and-drop is deliberately absent; the stage changes
 * on the lead screen where the lost reason and the note are asked for, so a card cannot
 * move without the trail that makes the reports mean anything.
 */
@Component({
  selector: 'marseilia-pipeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NoticeComponent],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">خط سير الطلبات</h1>
          <p class="text-sm text-ink-600">
            الطلبات المفتوحة بس. المرحلة بتتغير من صفحة العميل، ومعاها السبب والملاحظة.
          </p>
        </div>
        <div class="flex gap-2">
          <a routerLink="/crm" class="btn-secondary">قائمة العملاء</a>
          <a routerLink="/crm/inquiries" class="btn-secondary">الطلبات الواردة</a>
        </div>
      </header>

      @if (error()) {
        <marseilia-notice tone="danger" [message]="error() ?? ''">
          <button type="button" class="btn-secondary" (click)="load()">جرّب تاني</button>
        </marseilia-notice>
      }

      @if (loading()) {
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          @for (slot of [1, 2, 3, 4, 5]; track slot) {
            <div class="card h-40 animate-pulse bg-ink-100"></div>
          }
        </div>
      } @else if (total() === 0) {
        <div class="card p-8 text-center">
          <p class="font-display text-lg font-bold text-ink-900">مفيش طلبات مفتوحة</p>
          <p class="mt-1 text-sm text-ink-600">
            أول طلب من الموقع أو من إضافة عميل يدوي هيظهر هنا في عموده.
          </p>
          <a routerLink="/crm" class="btn-primary mt-4">أضف عميل</a>
        </div>
      } @else {
        <div class="grid gap-3 overflow-x-auto sm:grid-cols-2 lg:grid-cols-5">
          @for (column of columns(); track column.stage) {
            <div class="card flex min-w-44 flex-col p-3">
              <div class="mb-2 flex items-center justify-between">
                <p class="text-sm font-semibold text-ink-900">{{ column.label }}</p>
                <span class="badge bg-ink-100 text-ink-700"
                  ><bdi class="numeric">{{ n(column.items.length) }}</bdi></span
                >
              </div>
              <ul class="space-y-2">
                @for (lead of column.items; track lead.id) {
                  <li class="rounded-sm border border-line p-2">
                    <a
                      [routerLink]="['/crm', lead.id]"
                      class="block truncate text-sm font-medium text-brand-800 hover:underline"
                    >
                      {{ lead.contactName }}
                    </a>
                    <p class="truncate text-xs text-ink-500">
                      <bdi class="numeric" dir="ltr">{{ phone(lead.phone) }}</bdi>
                    </p>
                    @if (lead.propertyReference) {
                      <p class="truncate text-xs text-ink-500" dir="ltr">
                        {{ lead.propertyReference }}
                      </p>
                    }
                    <p class="mt-1 text-xs" [class.text-danger-700]="overdue(lead.nextActionAtUtc)">
                      {{ lead.nextActionAtUtc ? next(lead.nextActionAtUtc) : 'مفيش إجراء تالي' }}
                    </p>
                  </li>
                } @empty {
                  <li class="py-3 text-center text-xs text-ink-400">فاضي</li>
                }
              </ul>
            </div>
          }
        </div>
        @if (hidden() > 0) {
          <div class="card border-s-4 border-s-warning-700 p-3">
            <p class="text-sm text-warning-700">
              اللوحة دي بتعرض <bdi class="numeric">{{ n(total()) }}</bdi> طلب من أصل
              <bdi class="numeric">{{ n(serverTotal() ?? 0) }}</bdi> طلب مفتوح، والأعمدة اللي فوق
              ناقصها <bdi class="numeric">{{ n(hidden()) }}</bdi> طلب. استخدم قائمة العملاء لكل
              الطلبات.
            </p>
            <a routerLink="/crm" class="btn-secondary mt-2">افتح قائمة العملاء</a>
          </div>
        }
        <p class="text-xs text-ink-500">
          بيظهر هنا <bdi class="numeric">{{ n(total()) }}</bdi> طلب مفتوح من أصل آخر تحميل. الصفقات
          المكسوبة والمغلقة بتتشوف في التقارير.
        </p>
      }
    </section>
  `,
})
export class PipelinePage {
  private readonly api = inject(AdminApiService);

  readonly leads = signal<LeadListItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly total = computed(() => this.leads().length);
  /**
   * How many open leads the API says there are. The board asks for one page of a hundred, so this
   * is the only way it can tell the office that the columns are showing less than the truth.
   */
  readonly serverTotal = signal<number | null>(null);
  readonly hidden = computed(() => Math.max(0, (this.serverTotal() ?? 0) - this.leads().length));
  readonly n = (value: number) => formatNumber(value);
  readonly next = (value: string) => `${relativeArabic(value)} (${formatDate(value)})`;
  readonly phone = (value: string) => formatEgyptianPhone(value);
  readonly overdue = (value: string | null) => !!value && new Date(value).getTime() < Date.now();

  private readonly openStages: LeadStage[] = ['new', 'contacted', 'qualified', 'viewing', 'offer'];

  readonly columns = computed<Column[]>(() =>
    this.openStages.map((stage) => ({
      stage,
      label: STAGE_LABELS[stage],
      items: this.leads().filter((lead) => lead.stage === stage),
    })),
  );

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listLeads({ onlyOpen: true, page: 1, pageSize: 100, sort: 'next_action' }).subscribe({
      next: (page) => {
        this.leads.set(page.items);
        this.serverTotal.set(page.totalCount);
        this.loading.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.error.set(error.message ?? 'تعذر تحميل خط السير.');
      },
    });
  }
}
