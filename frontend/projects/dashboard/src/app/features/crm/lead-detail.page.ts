import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { AgentOption, LeadDetail, STAGE_LABELS } from '@marseilia/models';
import { formatDateTime, formatEgyptianPhone, formatPrice, relativeArabic } from '@marseilia/util';

/**
 * One lead, and every write the office does on it: log a call, move the stage, book a
 * viewing, add a task, close a task. Each form posts the contract in
 * docs/04_api_contracts.md and reloads the lead so the timeline shows the result.
 */
@Component({
  selector: 'marseilia-lead-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="space-y-4">
      @if (error()) {
        <p class="card p-4 text-sm text-danger-700">{{ error() }}</p>
      }
      @if (notice()) {
        <p class="card p-4 text-sm text-brand-800">{{ notice() }}</p>
      }

      @if (lead(); as l) {
        <header class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 class="font-display text-2xl font-bold text-ink-900">{{ l.contactName }}</h1>
            <p class="text-sm text-ink-600">
              <bdi class="numeric" dir="ltr">{{ l.reference }}</bdi> ·
              <bdi class="numeric" dir="ltr">{{ phone(l.phone) }}</bdi> ·
              {{ stage(l.stage) }}
            </p>
          </div>
          <div class="flex gap-2">
            <a [href]="'tel:' + l.phone" class="btn-secondary">اتصل</a>
            <a routerLink="/crm" class="btn-secondary">رجوع للقائمة</a>
          </div>
        </header>

        <div class="grid gap-4 lg:grid-cols-[1fr_20rem]">
          <div class="space-y-4">
            <div class="card p-5">
              <h2 class="mb-3 text-base font-semibold text-ink-900">التسلسل الزمني</h2>
              <ol class="space-y-3">
                @for (activity of l.activities; track activity.id) {
                  <li class="border-s-2 border-ink-200 ps-3">
                    <p class="text-xs text-ink-500">{{ when(activity.occurredAtUtc) }} · {{ activity.kind }}</p>
                    <p class="text-sm text-ink-800">{{ activity.body ?? '(بدون نص)' }}</p>
                  </li>
                } @empty {
                  <li class="text-sm text-ink-500">مفيش أنشطة مسجلة على الطلب ده لسه.</li>
                }
              </ol>
            </div>

            <div class="card p-5">
              <h2 class="mb-3 text-base font-semibold text-ink-900">المهام المفتوحة</h2>
              <ul class="space-y-2 text-sm">
                @for (task of l.openTasks; track task.id) {
                  <li class="flex flex-wrap items-center justify-between gap-2">
                    <span>{{ task.title }}</span>
                    <span class="flex items-center gap-2">
                      <span class="text-xs text-ink-500">{{ when(task.dueAtUtc) }}</span>
                      <button type="button" class="btn-secondary" [disabled]="busy()" (click)="closeTask(task.id, 'done')">تم</button>
                      <button type="button" class="btn-ghost" [disabled]="busy()" (click)="closeTask(task.id, 'snoozed')">تأجيل يوم</button>
                    </span>
                  </li>
                } @empty {
                  <li class="text-ink-500">مفيش مهام مفتوحة.</li>
                }
              </ul>
            </div>

            <div class="card space-y-4 p-5">
              <h2 class="text-base font-semibold text-ink-900">تسجيل نشاط</h2>
              <form class="grid gap-3 sm:grid-cols-[10rem_1fr]" [formGroup]="activityForm" (ngSubmit)="logActivity()" novalidate>
                <div>
                  <label class="label" for="activityKind">النوع</label>
                  <select id="activityKind" class="field" formControlName="kind">
                    <option value="call">مكالمة</option>
                    <option value="whatsapp">واتساب</option>
                    <option value="meeting">مقابلة</option>
                    <option value="note">ملاحظة</option>
                  </select>
                </div>
                <div>
                  <label class="label" for="activityBody">التفاصيل</label>
                  <input id="activityBody" class="field" formControlName="body" placeholder="مثال: اتصلت، طلب صور الشقة" />
                </div>
                <div class="sm:col-span-2 flex justify-end">
                  <button type="submit" class="btn-primary" [disabled]="busy() || activityForm.invalid">سجّل</button>
                </div>
              </form>
            </div>

            <div class="card space-y-4 p-5">
              <h2 class="text-base font-semibold text-ink-900">تغيير المرحلة</h2>
              <form class="grid gap-3 sm:grid-cols-2" [formGroup]="stageForm" (ngSubmit)="changeStage()" novalidate>
                <div>
                  <label class="label" for="stageSelect">المرحلة الجديدة</label>
                  <select id="stageSelect" class="field" formControlName="stage">
                    @for (option of stageOptions; track option) {
                      <option [value]="option">{{ label(option) }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="label" for="lostReason">سبب الإغلاق (لو المرحلة مغلق)</label>
                  <select id="lostReason" class="field" formControlName="lostReason">
                    <option value="">بدون</option>
                    @for (reason of lostReasons; track reason.code) {
                      <option [value]="reason.code">{{ reason.label }}</option>
                    }
                  </select>
                </div>
                <div class="sm:col-span-2">
                  <label class="label" for="stageNote">ملاحظة</label>
                  <input id="stageNote" class="field" formControlName="note" />
                </div>
                <div class="sm:col-span-2 flex justify-end">
                  <button type="submit" class="btn-primary" [disabled]="busy()">غيّر المرحلة</button>
                </div>
              </form>
            </div>

            <div class="card space-y-4 p-5">
              <h2 class="text-base font-semibold text-ink-900">حجز معاينة</h2>
              <form class="grid gap-3 sm:grid-cols-3" [formGroup]="viewingForm" (ngSubmit)="scheduleViewing()" novalidate>
                <div>
                  <label class="label" for="viewingProperty">رقم العقار</label>
                  <input id="viewingProperty" class="field" type="number" formControlName="propertyId" />
                </div>
                <div>
                  <label class="label" for="viewingAt">الميعاد</label>
                  <input id="viewingAt" class="field" type="datetime-local" formControlName="scheduledAt" />
                </div>
                <div>
                  <label class="label" for="viewingAgent">المسؤول</label>
                  <select id="viewingAgent" class="field" formControlName="agentId">
                    <option [value]="0">اختر</option>
                    @for (agent of agents(); track agent.id) {
                      <option [value]="agent.id">{{ agent.displayNameAr }}</option>
                    }
                  </select>
                </div>
                <p class="text-xs text-ink-500 sm:col-span-3">المعاينة بتعمل مهمة متابعة تلقائياً بعدها.</p>
                <div class="sm:col-span-3 flex justify-end">
                  <button type="submit" class="btn-primary" [disabled]="busy() || viewingForm.invalid">احجز المعاينة</button>
                </div>
              </form>
            </div>

            <div class="card space-y-4 p-5">
              <h2 class="text-base font-semibold text-ink-900">مهمة جديدة</h2>
              <form class="grid gap-3 sm:grid-cols-2" [formGroup]="taskForm" (ngSubmit)="createTask()" novalidate>
                <div class="sm:col-span-2">
                  <label class="label" for="taskTitle">المهمة</label>
                  <input id="taskTitle" class="field" formControlName="title" placeholder="مثال: أبعت صور الوحدات" />
                </div>
                <div>
                  <label class="label" for="taskType">النوع</label>
                  <select id="taskType" class="field" formControlName="type">
                    <option value="call">مكالمة</option>
                    <option value="whatsapp">واتساب</option>
                    <option value="meeting">مقابلة</option>
                    <option value="viewing">معاينة</option>
                    <option value="follow_up">متابعة</option>
                    <option value="document">مستند</option>
                    <option value="other">أخرى</option>
                  </select>
                </div>
                <div>
                  <label class="label" for="taskDue">الاستحقاق</label>
                  <input id="taskDue" class="field" type="datetime-local" formControlName="dueAt" />
                </div>
                <div class="sm:col-span-2">
                  <label class="label" for="taskAgent">المسؤول</label>
                  <select id="taskAgent" class="field" formControlName="agentId">
                    <option [value]="0">اختر</option>
                    @for (agent of agents(); track agent.id) {
                      <option [value]="agent.id">{{ agent.displayNameAr }}</option>
                    }
                  </select>
                </div>
                <div class="sm:col-span-2 flex justify-end">
                  <button type="submit" class="btn-primary" [disabled]="busy() || taskForm.invalid">أضف المهمة</button>
                </div>
              </form>
            </div>
          </div>

          <aside class="space-y-4">
            <div class="card space-y-2 p-5 text-sm">
              <p class="font-semibold text-ink-900">الطلب</p>
              <p class="text-ink-600">المصدر: {{ l.source }}</p>
              <p class="text-ink-600">العقار: <bdi class="numeric" dir="ltr">{{ l.propertyReference ?? '-' }}</bdi></p>
              <p class="text-ink-600">الميزانية: {{ budget(l) }}</p>
              <p class="text-ink-600">الغرف المطلوبة: {{ l.bedroomsWanted ?? '-' }}</p>
              <p class="text-ink-600">الموافقة على التواصل: {{ l.consentRecorded ? 'مسجلة' : 'غير مسجلة' }}</p>
              <p class="text-ink-600">أول رد: {{ l.firstResponseAtUtc ? when(l.firstResponseAtUtc) : 'لسه' }}</p>
              @if (l.requirements) {
                <p class="whitespace-pre-line text-ink-800">{{ l.requirements }}</p>
              }
            </div>
          </aside>
        </div>
      } @else if (!error()) {
        <p class="card p-6 text-sm text-ink-600">بنجيب بيانات الطلب...</p>
      }
    </section>
  `,
})
export class LeadDetailPage {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);

  readonly id = input<string | null>(null);
  readonly lead = signal<LeadDetail | null>(null);
  readonly agents = signal<AgentOption[]>([]);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly busy = signal(false);

  readonly stageOptions = Object.keys(STAGE_LABELS) as (keyof typeof STAGE_LABELS)[];

  readonly lostReasons = [
    { code: 'price_too_high', label: 'السعر عالي' },
    { code: 'chose_other_office', label: 'اختار مكتب تاني' },
    { code: 'chose_other_property', label: 'اختار عقار تاني' },
    { code: 'financing_failed', label: 'التمويل ما تمّش' },
    { code: 'no_response', label: 'مفيش رد' },
    { code: 'not_ready', label: 'مش جاهز دلوقتي' },
    { code: 'other', label: 'سبب تاني' },
  ];

  readonly activityForm = this.fb.nonNullable.group({
    kind: ['call'],
    body: ['', [Validators.required, Validators.minLength(2)]],
  });

  readonly stageForm = this.fb.nonNullable.group({
    stage: ['contacted'],
    lostReason: [''],
    note: [''],
  });

  readonly viewingForm = this.fb.nonNullable.group({
    propertyId: [0, [Validators.required, Validators.min(1)]],
    scheduledAt: ['', [Validators.required]],
    agentId: [0, [Validators.required, Validators.min(1)]],
  });

  readonly taskForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    type: ['call'],
    dueAt: ['', [Validators.required]],
    agentId: [0, [Validators.required, Validators.min(1)]],
  });

  readonly phone = (value: string) => formatEgyptianPhone(value);
  readonly when = (value: string) => `${relativeArabic(value)} · ${formatDateTime(value)}`;
  readonly label = (value: string) => STAGE_LABELS[value as keyof typeof STAGE_LABELS] ?? value;
  readonly stage = (value: string) => STAGE_LABELS[value as keyof typeof STAGE_LABELS] ?? value;
  readonly budget = (l: LeadDetail) =>
    l.budgetMin || l.budgetMax
      ? `${formatPrice(l.budgetMin)} - ${formatPrice(l.budgetMax)}`
      : 'غير محدد';

  private leadId = 0;

  constructor() {
    const id = Number(this.id());
    if (!Number.isFinite(id) || id <= 0) {
      this.error.set('رقم الطلب غير صحيح في اللينك.');
      return;
    }

    this.leadId = id;
    this.reload();
    this.api.agents().subscribe({
      next: (agents) => this.agents.set(agents),
      error: () => this.notice.set('قائمة المسؤولين مش متاحة دلوقتي، الاختيار هيتعطّل في المعاينة والمهام.'),
    });
  }

  logActivity(): void {
    if (this.activityForm.invalid) {
      this.activityForm.markAllAsTouched();
      return;
    }

    const value = this.activityForm.getRawValue();
    this.run(
      this.api.logActivity(this.leadId, { kind: value.kind, direction: 'outbound', body: value.body }),
      'النشاط اتسجل.',
    );
  }

  changeStage(): void {
    const value = this.stageForm.getRawValue();
    this.run(
      this.api.changeLeadStage(this.leadId, {
        stage: value.stage,
        lostReason: value.stage === 'lost' ? value.lostReason || null : null,
        note: value.note || null,
      }),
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
      this.api.scheduleViewing({
        leadId: this.leadId,
        propertyId: Number(value.propertyId),
        scheduledAtUtc: new Date(value.scheduledAt).toISOString(),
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
      this.api.createTask({
        leadId: this.leadId,
        assignedAgentId: Number(value.agentId),
        type: value.type,
        title: value.title,
        dueAtUtc: new Date(value.dueAt).toISOString(),
      }),
      'المهمة اتضافت.',
    );
  }

  closeTask(taskId: number, status: 'done' | 'snoozed'): void {
    this.run(this.api.completeTask(taskId, status, status === 'snoozed' ? 'تأجيل من لوحة الطلب' : null), status === 'done' ? 'المهمة اتقفلت.' : 'المهمة اتأجلت يوم.');
  }

  private run(work: { subscribe: (handlers: { next: () => void; error: (e: { message?: string }) => void }) => void }, success: string): void {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    work.subscribe({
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
        this.stageForm.patchValue({ stage: lead.stage }, { emitEvent: false });
        if (lead.propertyReference) {
          this.notice.set(null);
        }
      },
      error: (error: { message?: string }) => this.error.set(error.message ?? 'تعذر تحميل الطلب.'),
    });
  }
}
