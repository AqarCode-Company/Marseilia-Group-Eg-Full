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
  templateUrl: './pipeline.page.html',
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
