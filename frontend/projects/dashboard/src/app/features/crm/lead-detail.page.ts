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
import { AdminPropertyListItem, AgentOption, LeadDetail, STAGE_LABELS } from '@marseilia/models';
import { formatDateTime, formatEgyptianPhone, formatPrice, relativeArabic } from '@marseilia/util';
import { NoticeComponent } from '@marseilia/ui';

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
  imports: [ReactiveFormsModule, RouterLink, DateTimeFieldComponent, NoticeComponent],
  template: `
    <section class="space-y-4">
      @if (error()) {
        <marseilia-notice tone="danger" [message]="error() ?? ''" />
      }
      @if (notice()) {
        <marseilia-notice tone="success" [message]="notice() ?? ''" />
      }

      @if (lead(); as l) {
        <header class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 class="font-display text-2xl font-bold text-ink-900">{{ l.contactName }}</h1>
            <p class="text-sm text-ink-600">
              <bdi class="numeric" dir="ltr">{{ l.reference }}</bdi> ·
              <bdi class="numeric" dir="ltr">{{ phone(l.phone) }}</bdi> ·
              <span class="badge bg-ink-100 text-ink-700">{{ stageLabel(l.stage) }}</span>
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <a [href]="'tel:' + l.phone" class="btn-secondary">اتصال</a>
            <a [href]="whatsapp(l.phone)" target="_blank" rel="noopener" class="btn-secondary"
              >واتساب</a
            >
            @if (l.propertyId) {
              <a [routerLink]="['/properties', l.propertyId, 'edit']" class="btn-secondary"
                >العقار</a
              >
            }
            <a routerLink="/crm" class="btn-secondary">رجوع للقائمة</a>
          </div>
        </header>

        <div class="grid gap-4 lg:grid-cols-[1fr_20rem]">
          <div class="space-y-4">
            <div class="card p-4 sm:p-5">
              <h2 class="mb-3 text-base font-semibold text-ink-900">التسلسل الزمني</h2>
              <ol class="space-y-3">
                @for (activity of l.activities; track activity.id) {
                  <li class="border-s-2 border-line ps-3">
                    <p class="text-xs text-ink-500">
                      {{ when(activity.occurredAtUtc) }} · {{ kindLabel(activity.kind) }}
                      @if (activity.direction) {
                        · {{ activity.direction === 'inbound' ? 'وارد' : 'صادر' }}
                      }
                    </p>
                    <p class="text-sm text-ink-800">{{ activity.body ?? '(بدون نص)' }}</p>
                  </li>
                } @empty {
                  <li class="text-sm text-ink-500">
                    مفيش أنشطة مسجلة على الطلب ده لسه. أول مكالمة أو ملاحظة هتظهر هنا.
                  </li>
                }
              </ol>
            </div>

            <div class="card p-4 sm:p-5">
              <h2 class="mb-3 text-base font-semibold text-ink-900">المهام المفتوحة</h2>
              <ul class="space-y-2 text-sm">
                @for (task of l.openTasks; track task.id) {
                  <li
                    class="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 last:border-0"
                  >
                    <span class="min-w-0">
                      <span class="block">{{ task.title }}</span>
                      <span class="text-xs text-ink-500"
                        >{{ when(task.dueAtUtc) }} · {{ kindLabel(task.type) }}</span
                      >
                    </span>
                    <span class="flex items-center gap-2">
                      <button
                        type="button"
                        class="btn-secondary min-h-8 px-2 text-xs"
                        [disabled]="busy()"
                        (click)="closeTask(task.id, 'done')"
                      >
                        تم
                      </button>
                      <button
                        type="button"
                        class="btn-ghost min-h-8 px-2 text-xs"
                        [disabled]="busy()"
                        (click)="closeTask(task.id, 'snoozed')"
                      >
                        تأجيل يوم
                      </button>
                    </span>
                  </li>
                } @empty {
                  <li class="text-ink-500">مفيش مهام مفتوحة.</li>
                }
              </ul>
            </div>

            <div class="card space-y-3 p-4 sm:p-5">
              <h2 class="text-base font-semibold text-ink-900">تسجيل نشاط</h2>
              <form
                class="grid gap-3 sm:grid-cols-[10rem_1fr]"
                [formGroup]="activityForm"
                (ngSubmit)="logActivity()"
                novalidate
              >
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
                  <input
                    id="activityBody"
                    class="field"
                    formControlName="body"
                    placeholder="مثال: اتصلت، طلب صور الشقة"
                  />
                </div>
                <div class="flex justify-end sm:col-span-2">
                  <button
                    type="submit"
                    class="btn-primary"
                    [disabled]="busy() || activityForm.invalid"
                  >
                    سجّل
                  </button>
                </div>
              </form>
            </div>

            <div class="card space-y-3 p-4 sm:p-5">
              <h2 class="text-base font-semibold text-ink-900">تغيير المرحلة</h2>
              <form
                class="grid gap-3 sm:grid-cols-2"
                [formGroup]="stageForm"
                (ngSubmit)="changeStage()"
                novalidate
              >
                <div>
                  <label class="label" for="stageSelect">المرحلة الجديدة</label>
                  <select id="stageSelect" class="field" formControlName="stage">
                    @for (option of stageOptions; track option) {
                      <option [value]="option">{{ stageLabel(option) }}</option>
                    }
                  </select>
                </div>
                @if (stageForm.controls.stage.value === 'lost') {
                  <div>
                    <label class="label" for="lostReason"
                      >سبب الإغلاق <span class="text-danger-700">مطلوب</span></label
                    >
                    <select id="lostReason" class="field" formControlName="lostReason">
                      <option value="">اختر السبب</option>
                      @for (reason of lostReasons; track reason.code) {
                        <option [value]="reason.code">{{ reason.label }}</option>
                      }
                    </select>
                  </div>
                }
                <div class="sm:col-span-2">
                  <label class="label" for="stageNote">ملاحظة</label>
                  <input id="stageNote" class="field" formControlName="note" />
                </div>
                <div class="flex justify-end sm:col-span-2">
                  <button
                    type="submit"
                    class="btn-primary"
                    [disabled]="busy() || !canChangeStage()"
                  >
                    غيّر المرحلة
                  </button>
                </div>
              </form>
            </div>

            <div class="card space-y-3 p-4 sm:p-5">
              <h2 class="text-base font-semibold text-ink-900">حجز معاينة</h2>
              <form
                class="grid gap-3 sm:grid-cols-2"
                [formGroup]="viewingForm"
                (ngSubmit)="scheduleViewing()"
                novalidate
              >
                <div class="sm:col-span-2">
                  <label class="label" for="viewingPropertySearch">دور على العقار</label>
                  <input
                    id="viewingPropertySearch"
                    class="field"
                    placeholder="كود أو عنوان"
                    [value]="propertySearch()"
                    (input)="onPropertySearch($event)"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label class="label" for="viewingProperty">العقار</label>
                  <select id="viewingProperty" class="field" formControlName="propertyId">
                    <option [ngValue]="0">اختر عقار</option>
                    @for (property of filteredProperties(); track property.id) {
                      <option [ngValue]="property.id">
                        {{ property.referenceCode }} · {{ property.titleAr }}
                      </option>
                    }
                  </select>
                  @if (properties().length === 0) {
                    <p class="mt-1 text-xs text-warning-700">
                      مفيش عقارات في القائمة. أضف عقار الأول عشان تحجز معاينة.
                    </p>
                  }
                </div>
                <div>
                  <label class="label" for="viewingAt">الميعاد</label>
                  <marseilia-date-time fieldId="viewingAt" formControlName="scheduledAt" />
                </div>
                <div>
                  <label class="label" for="viewingAgent">المسؤول</label>
                  <select id="viewingAgent" class="field" formControlName="agentId">
                    <option [ngValue]="0">اختر</option>
                    @for (agent of agents(); track agent.id) {
                      <option [ngValue]="agent.id">{{ agent.displayNameAr }}</option>
                    }
                  </select>
                </div>
                <p class="text-xs text-ink-500 sm:col-span-2">
                  المعاينة بتعمل مهمة متابعة تلقائياً بعدها.
                </p>
                <div class="flex justify-end sm:col-span-2">
                  <button
                    type="submit"
                    class="btn-primary"
                    [disabled]="busy() || viewingForm.invalid"
                  >
                    احجز المعاينة
                  </button>
                </div>
              </form>
            </div>

            <div class="card space-y-3 p-4 sm:p-5">
              <h2 class="text-base font-semibold text-ink-900">مهمة جديدة</h2>
              <form
                class="grid gap-3 sm:grid-cols-2"
                [formGroup]="taskForm"
                (ngSubmit)="createTask()"
                novalidate
              >
                <div class="sm:col-span-2">
                  <label class="label" for="taskTitle">المهمة</label>
                  <input
                    id="taskTitle"
                    class="field"
                    formControlName="title"
                    placeholder="مثال: أبعت صور الوحدات"
                  />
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
                  <marseilia-date-time fieldId="taskDue" formControlName="dueAt" />
                </div>
                <div class="sm:col-span-2">
                  <label class="label" for="taskAgent">المسؤول</label>
                  <select id="taskAgent" class="field" formControlName="agentId">
                    <option [ngValue]="0">اختر</option>
                    @for (agent of agents(); track agent.id) {
                      <option [ngValue]="agent.id">{{ agent.displayNameAr }}</option>
                    }
                  </select>
                </div>
                <div class="flex justify-end sm:col-span-2">
                  <button type="submit" class="btn-primary" [disabled]="busy() || taskForm.invalid">
                    أضف المهمة
                  </button>
                </div>
              </form>
            </div>
          </div>

          <aside class="space-y-4">
            <div class="card space-y-2 p-4 text-sm sm:p-5">
              <p class="font-semibold text-ink-900">الطلب</p>
              <p class="text-ink-600">المصدر: {{ l.sourceDetail ?? l.source }}</p>
              <p class="text-ink-600">
                العقار:
                @if (l.propertyId) {
                  <a
                    [routerLink]="['/properties', l.propertyId, 'edit']"
                    class="font-medium text-brand-800 hover:underline"
                    dir="ltr"
                  >
                    {{ l.propertyReference }}
                  </a>
                } @else {
                  <span dir="ltr">{{ l.propertyReference ?? '-' }}</span>
                }
              </p>
              @if (l.email) {
                <p class="text-ink-600">
                  الإيميل: <bdi dir="ltr">{{ l.email }}</bdi>
                </p>
              }
              <p class="text-ink-600">المسؤول: {{ l.assignedAgentName ?? 'مش متسند لحد' }}</p>
              <p class="text-ink-600">
                الإجراء التالي:
                {{ l.nextActionAtUtc ? when(l.nextActionAtUtc) : 'مفيش إجراء محدد' }}
              </p>
              <p class="text-ink-600">الميزانية: {{ budget(l) }}</p>
              <p class="text-ink-600">الغرف المطلوبة: {{ l.bedroomsWanted ?? '-' }}</p>
              <p class="text-ink-600">
                الموافقة على التواصل: {{ l.consentRecorded ? 'مسجلة' : 'غير مسجلة' }}
              </p>
              <p class="text-ink-600">
                أول رد: {{ l.firstResponseAtUtc ? when(l.firstResponseAtUtc) : 'لسه' }}
              </p>
              @if (l.requirements) {
                <p class="whitespace-pre-line text-ink-800">{{ l.requirements }}</p>
              }
            </div>
          </aside>
        </div>
      } @else if (!error()) {
        <div class="card space-y-2 p-6">
          <div class="h-6 w-40 animate-pulse rounded-sm bg-ink-100"></div>
          <div class="h-24 animate-pulse rounded-sm bg-ink-100"></div>
        </div>
      }
    </section>
  `,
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
  readonly stageLabel = (value: string) =>
    STAGE_LABELS[value as keyof typeof STAGE_LABELS] ?? 'مرحلة غير معروفة';
  readonly kindLabel = (value: string) =>
    ({
      call: 'مكالمة',
      whatsapp: 'واتساب',
      meeting: 'مقابلة',
      note: 'ملاحظة',
      viewing: 'معاينة',
      email: 'إيميل',
      document: 'مستند',
      follow_up: 'متابعة',
      system: 'تغيير آلي',
      other: 'أخرى',
    })[value] ?? 'نشاط';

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
