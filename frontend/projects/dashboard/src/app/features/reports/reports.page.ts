import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AdminApiService } from '@marseilia/data-access';
import { ReportsResponse } from '@marseilia/models';
import { STAGE_LABELS } from '@marseilia/models';
import { PageHeaderComponent } from '@marseilia/ui';
import { formatNumber } from '@marseilia/util';

@Component({
  selector: 'marseilia-reports',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent],
  template: `
    <section class="space-y-5">
      <marseilia-page-header
        title="التقارير"
        description="أرقام من نفس قاعدة البيانات التشغيلية، بدون تصدير يدوي."
      />

      @if (error()) {
        <p class="card p-4 text-sm text-danger-700">{{ error() }}</p>
      }

      @if (reports(); as r) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="card min-w-0 p-5">
            <p class="text-sm text-ink-600">طلبات واردة</p>
            <p class="font-display text-2xl font-bold">
              <bdi class="numeric">{{ n(r.funnel.inquiries) }}</bdi>
            </p>
          </div>
          <div class="card min-w-0 p-5">
            <p class="text-sm text-ink-600">عملاء</p>
            <p class="font-display text-2xl font-bold">
              <bdi class="numeric">{{ n(r.funnel.leads) }}</bdi>
            </p>
          </div>
          <div class="card min-w-0 p-5">
            <p class="text-sm text-ink-600">وصلوا لمعاينة</p>
            <p class="font-display text-2xl font-bold">
              <bdi class="numeric">{{ n(r.funnel.viewings) }}</bdi>
            </p>
          </div>
          <div class="card min-w-0 p-5">
            <p class="text-sm text-ink-600">تم البيع</p>
            <p class="font-display text-2xl font-bold text-brand-800">
              <bdi class="numeric">{{ n(r.funnel.dealsWon) }}</bdi>
            </p>
          </div>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
          <div class="card min-w-0 p-5">
            <h2 class="mb-3 text-base font-semibold text-ink-900">خط السير المفتوح</h2>
            <ul class="space-y-2 text-sm">
              @for (stage of r.pipeline; track stage.stage) {
                <li class="flex items-center justify-between">
                  <span class="text-ink-700">{{ label(stage.stage) }}</span>
                  <bdi class="numeric font-semibold">{{ n(stage.count) }}</bdi>
                </li>
              } @empty {
                <li class="text-ink-500">مفيش طلبات مفتوحة.</li>
              }
            </ul>
          </div>

          <div class="card min-w-0 p-5">
            <h2 class="mb-3 text-base font-semibold text-ink-900">أداء الوسطاء</h2>
            <div class="overflow-x-auto">
              <table class="table-dense w-full text-sm">
                <thead class="text-ink-600">
                  <tr>
                    <th scope="col">الوسيط</th>
                    <th scope="col">مفتوح</th>
                    <th scope="col">مغلق بنجاح</th>
                    <th scope="col">متأخر</th>
                  </tr>
                </thead>
                <tbody>
                  @for (agent of r.agents; track agent.agentName) {
                    <tr>
                      <td>{{ agent.agentName }}</td>
                      <td>
                        <bdi class="numeric">{{ n(agent.openLeads) }}</bdi>
                      </td>
                      <td>
                        <bdi class="numeric">{{ n(agent.wonDeals) }}</bdi>
                      </td>
                      <td>
                        <bdi class="numeric" [class.text-danger-700]="agent.overdueTasks > 0">{{
                          n(agent.overdueTasks)
                        }}</bdi>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="4" class="text-ink-500">مفيش وسطاء مسجلين.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <div class="card min-w-0 p-5">
            <h2 class="mb-3 text-base font-semibold text-ink-900">عقارات راكدة (٤٥ يوم+)</h2>
            <ul class="space-y-2 text-sm">
              @for (item of r.staleListings; track item.propertyId) {
                <li class="flex items-center justify-between gap-2">
                  <span class="truncate text-ink-800">{{ item.titleAr }}</span>
                  <span class="whitespace-nowrap text-xs text-ink-500">
                    <bdi class="numeric">{{ item.referenceCode }}</bdi> ·
                    <bdi class="numeric">{{ n(item.daysListed) }}</bdi> يوم ·
                    <bdi class="numeric">{{ n(item.mediaCount) }}</bdi> صورة
                  </span>
                </li>
              } @empty {
                <li class="text-ink-500">مفيش عقارات عدّت ٤٥ يوم.</li>
              }
            </ul>
          </div>

          <div class="card min-w-0 p-5">
            <h2 class="mb-3 text-base font-semibold text-ink-900">متوسط سعر المتر (سعر طلب)</h2>
            <ul class="space-y-2 text-sm">
              @for (street of r.streetPricing; track street.locationNameAr) {
                <li class="flex items-center justify-between">
                  <span class="text-ink-700">{{ street.locationNameAr }}</span>
                  <span
                    ><bdi class="numeric font-semibold">{{ n(street.averagePricePerSqm) }}</bdi>
                    ج.م/م² · <bdi class="numeric">{{ n(street.closedDeals) }}</bdi> عقار</span
                  >
                </li>
              } @empty {
                <li class="text-ink-500">مفيش عقارات بسعر ومساحة معروفين.</li>
              }
            </ul>
            <p class="mt-3 text-xs text-ink-500">
              ده سعر طلب من العقارات المتاحة، مش سعر صفقات مغلقة.
            </p>
          </div>
        </div>
      } @else if (!error()) {
        <p class="card p-6 text-sm text-ink-600">بنحسب التقارير...</p>
      }
    </section>
  `,
})
export class ReportsPage {
  private readonly api = inject(AdminApiService);
  readonly reports = signal<ReportsResponse | null>(null);
  readonly error = signal<string | null>(null);
  readonly n = (value: number) => formatNumber(value);
  readonly label = (stage: string) => STAGE_LABELS[stage as keyof typeof STAGE_LABELS] ?? 'مرحلة غير معروفة';

  constructor() {
    this.api.reports().subscribe({
      next: (reports) => this.reports.set(reports),
      error: (error: { message?: string }) =>
        this.error.set(error.message ?? 'تعذر تحميل التقارير.'),
    });
  }
}
