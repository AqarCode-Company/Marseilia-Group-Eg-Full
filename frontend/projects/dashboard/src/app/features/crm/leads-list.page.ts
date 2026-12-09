import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminApiService } from '@marseilia/data-access';
import { AgentOption, LeadListItem, PagedResult, STAGE_LABELS } from '@marseilia/models';
import { formatDate, formatEgyptianPhone, relativeArabic } from '@marseilia/util';

@Component({
  selector: 'marseilia-leads-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">العملاء والطلبات</h1>
          <p class="text-sm text-ink-600">كل طلب من الموقع بيتحول لعميل، وكل عميل له مسؤول وإجراء تالي.</p>
        </div>
        <nav class="flex gap-2">
          <a routerLink="/crm/pipeline" class="btn-secondary">خط السير</a>
          <a routerLink="/crm/inquiries" class="btn-secondary">الطلبات</a>
          <button type="button" class="btn-primary" (click)="toggleNew()">
            {{ showNew() ? 'إلغاء' : 'عميل جديد' }}
          </button>
        </nav>
      </header>

      @if (showNew()) {
        <form class="card grid gap-3 p-5 sm:grid-cols-2" [formGroup]="newLead" (ngSubmit)="createLead()" novalidate>
          <div>
            <label class="label" for="fullName">الاسم</label>
            <input id="fullName" class="field" formControlName="fullName" />
          </div>
          <div>
            <label class="label" for="phone">الموبايل</label>
            <input id="phone" class="field" formControlName="phone" placeholder="01xxxxxxxxx" dir="ltr" />
          </div>
          <div>
            <label class="label" for="intent">نوع الطلب</label>
            <select id="intent" class="field" formControlName="intent">
              <option value="buy">شراء</option>
              <option value="rent">إيجار</option>
              <option value="sell">بيع وحدة</option>
              <option value="invest">استثمار</option>
            </select>
          </div>
          <div>
            <label class="label" for="source">المصدر</label>
            <select id="source" class="field" formControlName="source">
              <option value="">بدون</option>
              @for (source of sources; track source.code) {
                <option [value]="source.code">{{ source.label }}</option>
              }
            </select>
          </div>
          <div>
            <label class="label" for="budgetMin">الميزانية من</label>
            <input id="budgetMin" class="field" type="number" formControlName="budgetMin" />
          </div>
          <div>
            <label class="label" for="budgetMax">الميزانية إلى</label>
            <input id="budgetMax" class="field" type="number" formControlName="budgetMax" />
          </div>
          <div>
            <label class="label" for="bedroomsWanted">عدد الغرف</label>
            <input id="bedroomsWanted" class="field" type="number" formControlName="bedroomsWanted" />
          </div>
          <div>
            <label class="label" for="newLeadAgent">المسؤول</label>
            <select id="newLeadAgent" class="field" formControlName="assignedAgentId">
              <option [value]="0">بدون إسناد</option>
              @for (agent of agents(); track agent.id) {
                <option [value]="agent.id">{{ agent.displayNameAr }}</option>
              }
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="label" for="requirements">الطلبات</label>
            <input id="requirements" class="field" formControlName="requirements" placeholder="مثال: ٣ غرف، الدور الثالث، قريب من المدارس" />
          </div>
          @if (newLeadError()) {
            <p class="text-sm text-danger-700 sm:col-span-2">{{ newLeadError() }}</p>
          }
          <div class="sm:col-span-2 flex justify-end">
            <button type="submit" class="btn-primary" [disabled]="saving() || newLead.invalid">احفظ العميل</button>
          </div>
        </form>
      }

      <div class="card flex flex-wrap items-end gap-3 p-4">
        <div class="min-w-40 flex-1">
          <label class="label" for="q">بحث بالاسم أو الرقم</label>
          <input id="q" class="field" (change)="onQuery($event)" />
        </div>
        <div>
          <label class="label" for="stage">المرحلة</label>
          <select id="stage" class="field" (change)="onStage($event)">
            <option value="">كل المراحل</option>
            @for (stage of stages; track stage) {
              <option [value]="stage">{{ label(stage) }}</option>
            }
          </select>
        </div>
      </div>

      @if (error()) {
        <p class="card p-4 text-sm text-danger-700">{{ error() }}</p>
      }

      <div class="card overflow-x-auto">
        <table class="table-dense w-full">
          <thead class="bg-ink-50 text-ink-600">
            <tr>
              <th scope="col">المرجع</th>
              <th scope="col">العميل</th>
              <th scope="col">الموبايل</th>
              <th scope="col">المرحلة</th>
              <th scope="col">العقار</th>
              <th scope="col">الإجراء التالي</th>
              <th scope="col">المسؤول</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="7" class="py-8 text-center text-sm text-ink-500">بنجيب العملاء...</td></tr>
            } @else if ((page()?.items?.length ?? 0) === 0) {
              <tr><td colspan="7" class="py-8 text-center text-sm text-ink-500">مفيش عملاء مطابقين للفلاتر دي.</td></tr>
            } @else {
              @for (lead of page()?.items ?? []; track lead.id) {
                <tr>
                  <td class="font-mono text-xs" dir="ltr">{{ lead.reference }}</td>
                  <td><a [routerLink]="['/crm', lead.id]" class="font-medium text-brand-800 hover:underline">{{ lead.contactName }}</a></td>
                  <td><bdi class="numeric" dir="ltr">{{ phone(lead.phone) }}</bdi></td>
                  <td><span class="badge bg-ink-100 text-ink-700">{{ label(lead.stage) }}</span></td>
                  <td class="font-mono text-xs" dir="ltr">{{ lead.propertyReference ?? '-' }}</td>
                  <td>{{ lead.nextActionAtUtc ? next(lead.nextActionAtUtc) : 'مفيش' }}</td>
                  <td>{{ lead.assignedAgentName ?? 'غير مسند' }}</td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      @if ((page()?.totalPages ?? 0) > 1) {
        <nav class="flex items-center justify-center gap-2">
          <button type="button" class="btn-secondary" [disabled]="page()!.page <= 1" (click)="goTo(page()!.page - 1)">السابق</button>
          <span class="text-sm text-ink-700">صفحة <bdi class="numeric">{{ page()!.page }}</bdi> من <bdi class="numeric">{{ page()!.totalPages }}</bdi></span>
          <button type="button" class="btn-secondary" [disabled]="page()!.page >= page()!.totalPages" (click)="goTo(page()!.page + 1)">التالي</button>
        </nav>
      }
    </section>
  `,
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

  readonly sources = [
    { code: 'website_form', label: 'نموذج الموقع' },
    { code: 'whatsapp_click', label: 'واتساب' },
    { code: 'phone_call', label: 'مكالمة هاتفية' },
    { code: 'walk_in', label: 'زيارة للمكتب' },
    { code: 'facebook', label: 'فيسبوك' },
    { code: 'google_maps', label: 'جوجل مابس' },
    { code: 'classifieds', label: 'إعلانات مبوبة' },
    { code: 'referral', label: 'توصية من عميل' },
    { code: 'other', label: 'أخرى' },
  ];

  readonly newLead = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    phone: ['', [Validators.required, Validators.minLength(9)]],
    intent: ['buy'],
    source: [''],
    budgetMin: [null as number | null],
    budgetMax: [null as number | null],
    bedroomsWanted: [null as number | null],
    assignedAgentId: [0],
    requirements: [''],
  });
  readonly stages = Object.keys(STAGE_LABELS) as (keyof typeof STAGE_LABELS)[];

  private filters: Record<string, unknown> = { page: 1, pageSize: 25, sort: 'newest' };

  readonly label = (stage: string) => STAGE_LABELS[stage as keyof typeof STAGE_LABELS] ?? stage;
  readonly phone = (value: string) => formatEgyptianPhone(value);
  readonly next = (value: string) => `${relativeArabic(value)} (${formatDate(value)})`;

  constructor() {
    this.load();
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
        fullName: value.fullName,
        phone: value.phone,
        intent: value.intent,
        source: value.source || null,
        budgetMin: value.budgetMin === null ? null : Number(value.budgetMin),
        budgetMax: value.budgetMax === null ? null : Number(value.budgetMax),
        bedroomsWanted: value.bedroomsWanted === null ? null : Number(value.bedroomsWanted),
        assignedAgentId: Number(value.assignedAgentId) || null,
        requirements: value.requirements || null,
      })
      .subscribe({
        next: (lead) => {
          this.saving.set(false);
          this.newLead.reset({ intent: 'buy', assignedAgentId: 0 });
          this.showNew.set(false);
          void this.router.navigate(['/crm', lead.id]);
        },
        error: (error: { message?: string }) => {
          this.saving.set(false);
          this.newLeadError.set(error.message ?? 'تعذر حفظ العميل.');
        },
      });
  }

  onQuery(event: Event): void {
    this.filters = { ...this.filters, q: (event.target as HTMLInputElement).value || null, page: 1 };
    this.load();
  }

  onStage(event: Event): void {
    this.filters = { ...this.filters, stage: (event.target as HTMLSelectElement).value || null, page: 1 };
    this.load();
  }

  goTo(page: number): void {
    this.filters = { ...this.filters, page };
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.api.listLeads(this.filters).subscribe({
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
