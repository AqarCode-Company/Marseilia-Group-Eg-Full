import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { DateTimeFieldComponent } from '../../shared/date-time-field.component';
import { AdminPropertyListItem, AgentOption, LeadDetail, STAGE_LABELS, taskKindLabel } from '@marseilia/models';
import {
  formatDateTime,
  formatEgyptianPhone,
  formatPrice,
  relativeArabic,
  relativePastArabic,
} from '@marseilia/util';
import { NoticeComponent, SelectFieldComponent } from '@marseilia/ui';

/**
 * One lead, and every write the office does on it: log a call or a note, move the stage,
 * book a viewing, add a task, close or snooze a task.
 *
 * The stage change sends the row version the API gave us as If-Match, so two people on
 * the same lead get a clear conflict instead of one silently overwriting the other. The
 * viewing form picks the property from the real list: a typed id was a 404 waiting to
 * happen, and the API now refuses an unknown property outright.
 */
@Component({
  selector: 'marseilia-lead-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SelectFieldComponent, ReactiveFormsModule, RouterLink, DateTimeFieldComponent, NoticeComponent],
  templateUrl: './lead-detail.page.html',
})
export class LeadDetailPage implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly id = input<string | null>(null);
  readonly lead = signal<LeadDetail | null>(null);
  readonly agents = signal<AgentOption[]>([]);
  readonly properties = signal<AdminPropertyListItem[]>([]);
  readonly propertySearch = signal('');
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busy = signal(false);

  readonly stageOptions = Object.keys(STAGE_LABELS) as (keyof typeof STAGE_LABELS)[];
  readonly stageSelectOptions = computed(() =>
    this.stageOptions.map((code) => ({ value: code, label: this.stageLabel(code) })),
  );
  readonly propertyOptions = computed(() =>
    this.filteredProperties().map((property) => ({
      value: property.id,
      label: `${property.referenceCode} · ${property.titleAr}`,
    })),
  );
  readonly agentOptions = computed(() =>
    this.agents().map((agent) => ({ value: agent.id, label: agent.displayNameAr })),
  );
  readonly activityKindOptions = [
    { value: 'call', label: 'مكالمة' },
    { value: 'whatsapp', label: 'واتساب' },
    { value: 'meeting', label: 'مقابلة' },
    { value: 'note', label: 'ملاحظة' },
  ];
  readonly taskTypeOptions = [
    { value: 'call', label: 'مكالمة' },
    { value: 'whatsapp', label: 'واتساب' },
    { value: 'meeting', label: 'مقابلة' },
    { value: 'viewing', label: 'معاينة' },
    { value: 'follow_up', label: 'متابعة' },
    { value: 'document', label: 'مستند' },
    { value: 'other', label: 'أخرى' },
  ];
  readonly lostReasonOptions = computed(() =>
    this.lostReasons.map((reason) => ({ value: reason.code, label: reason.label })),
  );

  readonly lostReasons = [
    { code: 'price_too_high', label: 'السعر عالي' },
    { code: 'chose_other_office', label: 'اختار مكتب تاني' },
    { code: 'chose_other_property', label: 'اختار عقار تاني' },
    { code: 'financing_failed', label: 'التمويل ما تمّش' },
    { code: 'no_response', label: 'مفيش رد' },
    { code: 'not_ready', label: 'مش جاهز دلوقتي' },
    { code: 'other', label: 'سبب تاني' }];

  readonly filteredProperties = computed(() => {
    const term = this.propertySearch().trim().toLowerCase();
    if (!term) return this.properties();
    return this.properties().filter(
      (property) =>
        property.referenceCode.toLowerCase().includes(term) ||
        property.titleAr.toLowerCase().includes(term),
    );
  });

  readonly activityForm = this.fb.group({
    kind: ['call'],
    body: ['', [Validators.required, Validators.minLength(2)]],
  });

  readonly stageForm = this.fb.group({
    stage: ['contacted'],
    lostReason: [''],
    note: [''],
  });

  readonly viewingForm = this.fb.group({
    propertyId: [0, [Validators.required, Validators.min(1)]],
    scheduledAt: ['', [Validators.required]],
    agentId: [0, [Validators.required, Validators.min(1)]],
  });

  readonly taskForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    type: ['call'],
    dueAt: ['', [Validators.required]],
    agentId: [0, [Validators.required, Validators.min(1)]],
  });

  readonly phone = (value: string) => formatEgyptianPhone(value);
  readonly whatsapp = (phone: string) => `https://wa.me/${phone.replace(/[^\d]/g, '')}`;
  readonly when = (value: string) => `${relativeArabic(value)} · ${formatDateTime(value)}`;
  /** Something that already happened: «قبل ٤ أيام», not «متأخر». */
  readonly whenPast = (value: string) => `${relativePastArabic(value)} · ${formatDateTime(value)}`;
  readonly stageLabel = (value: string) =>
    STAGE_LABELS[value as keyof typeof STAGE_LABELS] ?? 'مرحلة غير معروفة';
  readonly kindLabel = (value: string) => taskKindLabel(value);

  readonly budget = (l: LeadDetail) =>
    l.budgetMin || l.budgetMax
      ? `${formatPrice(l.budgetMin)} - ${formatPrice(l.budgetMax)}`
      : 'غير محدد';

  private leadId = 0;

  /** Inputs arrive after construction and before ngOnInit, never before it. */
  ngOnInit(): void {
    const raw = this.id() ?? this.route.snapshot.paramMap.get('id');
    const id = Number(raw);
    if (!Number.isFinite(id) || id <= 0) {
      this.error.set(`رقم الطلب غير صحيح في اللينك (${raw ?? 'بدون رقم'}).`);
      return;
    }

    this.leadId = id;
    this.reload();

    this.api.agents().subscribe({
      next: (agents) => this.agents.set(agents),
      error: () =>
        this.notice.set('قائمة المسؤولين مش متاحة دلوقتي، الاختيار هيتعطّل في المعاينة والمهام.'),
    });

    this.api.listProperties({ page: 1, pageSize: 100, sort: 'updated' }).subscribe({
      next: (page) => this.properties.set(page.items),
      error: () =>
        this.notice.set('قائمة العقارات مش متاحة دلوقتي، حجز المعاينة محتاج عقار من القائمة.'),
    });
  }

  /** A method, not a computed: the form control's value is not a signal. */
  canChangeStage(): boolean {
    const stage = this.stageForm.controls.stage.value;
    if (stage === this.lead()?.stage) return false;
    return stage !== 'lost' || !!this.stageForm.controls.lostReason.value;
  }

  onPropertySearch(event: Event): void {
    this.propertySearch.set((event.target as HTMLInputElement).value);
  }

  logActivity(): void {
    if (this.activityForm.invalid) {
      this.activityForm.markAllAsTouched();
      return;
    }

    const value = this.activityForm.getRawValue();
    this.run(
      () =>
        this.api.logActivity(this.leadId, {
          kind: value.kind ?? 'call',
          direction: 'outbound',
          body: value.body ?? '',
        }),
      'النشاط اتسجل.',
    );
  }

  changeStage(): void {
    const value = this.stageForm.getRawValue();
    this.run(
      () =>
        this.api.changeLeadStage(
          this.leadId,
          {
            stage: value.stage ?? 'contacted',
            lostReason: value.stage === 'lost' ? value.lostReason || null : null,
            note: value.note || null,
          },
          this.lead()?.rowVersion ?? null,
        ),
      'المرحلة اتغيرت.',
    );
  }

  scheduleViewing(): void {
    if (this.viewingForm.invalid) {
      this.viewingForm.markAllAsTouched();
      return;
    }

    const value = this.viewingForm.getRawValue();
    this.run(
      () =>
        this.api.scheduleViewing({
          leadId: this.leadId,
          propertyId: Number(value.propertyId),
          scheduledAtUtc: new Date(value.scheduledAt ?? '').toISOString(),
          agentId: Number(value.agentId),
        }),
      'المعاينة اتحددت، ومهمة المتابعة اتضافت.',
    );
  }

  createTask(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const value = this.taskForm.getRawValue();
    this.run(
      () =>
        this.api.createTask({
          leadId: this.leadId,
          assignedAgentId: Number(value.agentId),
          type: value.type ?? 'call',
          title: value.title ?? '',
          dueAtUtc: new Date(value.dueAt ?? '').toISOString(),
        }),
      'المهمة اتضافت.',
    );
  }

  closeTask(taskId: number, status: 'done' | 'snoozed'): void {
    if (status === 'snoozed' && !confirm('تأجيل المهمة يوم؟')) return;
    this.run(
      () =>
        this.api.completeTask(taskId, status, status === 'snoozed' ? 'تأجيل من لوحة الطلب' : null),
      status === 'done' ? 'المهمة اتقفلت.' : 'المهمة اتأجلت يوم.',
    );
  }

  private run(
    work: () => {
      subscribe: (handlers: { next: () => void; error: (e: { message?: string }) => void }) => void;
    },
    success: string,
  ): void {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    work().subscribe({
      next: () => {
        this.busy.set(false);
        this.notice.set(success);
        this.reload();
      },
      error: (error: { message?: string }) => {
        this.busy.set(false);
        this.error.set(error.message ?? 'الإجراء ما تمّش. جرّب تاني.');
      },
    });
  }

  private reload(): void {
    this.api.getLead(this.leadId).subscribe({
      next: (lead) => {
        this.lead.set(lead);
        this.stageForm.patchValue(
          { stage: lead.stage, lostReason: '', note: '' },
          { emitEvent: false },
        );
      },
      error: (error: { message?: string }) => this.error.set(error.message ?? 'تعذر تحميل الطلب.'),
    });
  }
}
