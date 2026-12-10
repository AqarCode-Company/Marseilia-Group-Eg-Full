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
  templateUrl: './reports.page.html',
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
