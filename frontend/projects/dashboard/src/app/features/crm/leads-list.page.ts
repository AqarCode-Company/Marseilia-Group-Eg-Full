import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import {
  AdminPropertyListItem,
  AgentOption,
  LeadListItem,
  PagedResult,
  STAGE_LABELS,
} from '@marseilia/models';
import { formatDate, formatEgyptianPhone, formatNumber, relativeArabic } from '@marseilia/util';
import { NoticeComponent, PaginationComponent, SearchFieldComponent, SelectFieldComponent } from '@marseilia/ui';

/**
 * Every lead in one table, with the filters the office actually uses: stage, source,
 * open-only and free text. Creating a lead here is the walk-in path: the phone is the
 * identity, so an existing number reuses the existing contact instead of duplicating it.
 */
@Component({
  selector: 'marseilia-leads-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, NoticeComponent, SelectFieldComponent, SearchFieldComponent, PaginationComponent],
  templateUrl: './leads-list.page.html',
})
export class LeadsListPage {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly page = signal<PagedResult<LeadListItem> | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly showNew = signal(false);
  readonly saving = signal(false);
  readonly newLeadError = signal<string | null>(null);
  readonly agents = signal<AgentOption[]>([]);
  /** The listings a call can be about. The same list the lead screen picks from. */
  readonly properties = signal<AdminPropertyListItem[]>([]);

  readonly query = signal('');
  readonly stage = signal('');
  readonly source = signal('');
  readonly sort = signal('newest');
  readonly onlyOpen = signal(true);
  private currentPage = 1;

  readonly items = computed(() => this.page()?.items ?? []);
  readonly n = (value: number) => formatNumber(value);

  readonly sources = [
    { code: 'website_form', label: 'نموذج الموقع' },
    { code: 'whatsapp_click', label: 'واتساب' },
    { code: 'phone_call', label: 'مكالمة هاتفية' },
    { code: 'walk_in', label: 'زيارة للمكتب' },
    { code: 'facebook', label: 'فيسبوك' },
    { code: 'google_maps', label: 'جوجل مابس' },
    { code: 'classifieds', label: 'إعلانات مبوبة' },
    { code: 'referral', label: 'توصية من عميل' },
    { code: 'other', label: 'أخرى' }];

  readonly newLead = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    phone: ['', [Validators.required, Validators.minLength(9)]],
    intent: ['buy'],
    source: [''],
    budgetMin: [null as number | null],
    budgetMax: [null as number | null],
    bedroomsWanted: [null as number | null],
    assignedAgentId: [0],
    requirements: [''],
    email: [''],
    sourceDetail: [''],
    propertyId: [0],
  });

  readonly stages = Object.keys(STAGE_LABELS) as (keyof typeof STAGE_LABELS)[];

  readonly stageOptions = this.stages.map((stage) => ({ value: stage, label: STAGE_LABELS[stage] }));
  readonly intentOptions = [
    { value: 'buy', label: 'شراء' },
    { value: 'rent', label: 'إيجار' },
    { value: 'sell', label: 'بيع وحدة' },
    { value: 'invest', label: 'استثمار' },
    { value: 'other', label: 'أخرى' },
  ];
  readonly sourceOptions = this.sources.map((source) => ({
    value: source.code,
    label: source.label,
  }));
  readonly propertyOptions = computed(() =>
    this.properties().map((property) => ({
      value: property.id,
      label: `${property.referenceCode} · ${property.titleAr}`,
    })),
  );
  readonly agentOptions = computed(() =>
    this.agents().map((agent) => ({ value: agent.id, label: agent.displayNameAr })),
  );
  readonly sortOptions = [
    { value: 'newest', label: 'الأحدث' },
    { value: 'next_action', label: 'الإجراء التالي' },
    { value: 'updated', label: 'آخر تعديل' },
  ];

  readonly label = (stage: string) => STAGE_LABELS[stage as keyof typeof STAGE_LABELS] ?? 'مرحلة غير معروفة';
  readonly phone = (value: string) => formatEgyptianPhone(value);
  readonly next = (value: string) => `${relativeArabic(value)} (${formatDate(value)})`;
  readonly isOverdue = (value: string | null) => !!value && new Date(value).getTime() < Date.now();

  readonly intentLabel = (code: string) =>
    ({ buy: 'شراء', rent: 'إيجار', sell: 'بيع وحدة', invest: 'استثمار', other: 'أخرى' })[code] ??
    code;

  readonly stageClass = (code: string) => {
    switch (code) {
      case 'won':
        return 'bg-success-50 text-success-600';
      case 'lost':
        return 'bg-danger-50 text-danger-700';
      case 'viewing':
      case 'offer':
        return 'bg-warning-50 text-warning-700';
      default:
        return 'bg-ink-100 text-ink-700';
    }
  };

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.load();
    this.api.listProperties({ page: 1, pageSize: 100, sort: 'updated' }).subscribe({
      next: (page) => this.properties.set(page.items),
      // Without the list the form still works: the property can be attached on the lead screen.
      error: () => this.properties.set([]),
    });

    this.api.agents().subscribe({
      next: (agents) => this.agents.set(agents),
      error: () => this.newLeadError.set('قائمة المسؤولين مش متاحة، الحفظ هيتم بدون إسناد.'),
    });
  }

  toggleNew(): void {
    this.showNew.set(!this.showNew());
    this.newLeadError.set(null);
  }

  createLead(): void {
    if (this.newLead.invalid) {
      this.newLead.markAllAsTouched();
      return;
    }

    const value = this.newLead.getRawValue();
    this.saving.set(true);
    this.newLeadError.set(null);
    this.api
      .createLead({
        fullName: value.fullName ?? '',
        phone: value.phone ?? '',
        intent: value.intent ?? 'buy',
        source: value.source || null,
        budgetMin: value.budgetMin === null ? null : Number(value.budgetMin),
        budgetMax: value.budgetMax === null ? null : Number(value.budgetMax),
        bedroomsWanted: value.bedroomsWanted === null ? null : Number(value.bedroomsWanted),
        assignedAgentId: Number(value.assignedAgentId) || null,
        requirements: value.requirements || null,
        email: value.email || null,
        sourceDetail: value.sourceDetail || null,
        propertyId: Number(value.propertyId) || null,
      })
      .subscribe({
        next: (lead) => {
          this.saving.set(false);
          this.newLead.reset({ intent: 'buy', assignedAgentId: 0, propertyId: 0 });
          this.showNew.set(false);
          void this.router.navigate(['/crm', lead.id]);
        },
        error: (error: { message?: string }) => {
          this.saving.set(false);
          this.newLeadError.set(
            `مفيش عميل اتحفظ. ${error.message ?? 'جرّب تاني، ولو المشكلة فضلت قول للمسؤول.'}`,
          );
        },
      });
  }

  onQuery(value: string): void {
    this.query.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.currentPage = 1;
      this.load();
    }, 300);
  }

  onStage(value: string): void {
    this.stage.set(value);
    this.currentPage = 1;
    this.load();
  }

  onSource(value: string): void {
    this.source.set(value);
    this.currentPage = 1;
    this.load();
  }

  onSort(value: string): void {
    this.sort.set(value);
    this.currentPage = 1;
    this.load();
  }

  onOnlyOpen(event: Event): void {
    this.onlyOpen.set((event.target as HTMLInputElement).checked);
    this.currentPage = 1;
    this.load();
  }

  goTo(page: number): void {
    this.currentPage = page;
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .listLeads({
        q: this.query() || null,
        stage: this.stage() || null,
        source: this.source() || null,
        onlyOpen: this.onlyOpen(),
        sort: this.sort(),
        page: this.currentPage,
        pageSize: 25,
      })
      .subscribe({
        next: (page) => {
          this.page.set(page);
          this.loading.set(false);
        },
        error: (error: { message?: string }) => {
          this.loading.set(false);
          this.error.set(error.message ?? 'تعذر تحميل العملاء.');
        },
      });
  }
}
