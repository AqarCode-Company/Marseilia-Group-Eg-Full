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

/**
 * Every lead in one table, with the filters the office actually uses: stage, source,
 * open-only and free text. Creating a lead here is the walk-in path: the phone is the
 * identity, so an existing number reuses the existing contact instead of duplicating it.
 */
@Component({
  selector: 'marseilia-leads-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="space-y-4">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">العملاء والطلبات</h1>
          <p class="text-sm text-ink-600">
            @if (page(); as p) {
              <bdi class="numeric">{{ n(p.totalCount) }}</bdi> عميل في النتيجة الحالية.
            } @else {
              كل طلب من الموقع بيتحول لعميل، وكل عميل له مسؤول وإجراء تالي.
            }
          </p>
        </div>
        <nav class="flex flex-wrap gap-2">
          <a routerLink="/crm/pipeline" class="btn-secondary">خط السير</a>
          <a routerLink="/crm/inquiries" class="btn-secondary">الطلبات</a>
          <button type="button" class="btn-primary" (click)="toggleNew()">
            {{ showNew() ? 'إلغاء' : 'عميل جديد' }}
          </button>
        </nav>
      </header>

      @if (showNew()) {
        <form
          class="card grid gap-3 p-4 sm:grid-cols-2 sm:p-5"
          [formGroup]="newLead"
          (ngSubmit)="createLead()"
          novalidate
        >
          <div>
            <label class="label" for="fullName">الاسم</label>
            <input id="fullName" class="field" formControlName="fullName" autocomplete="off" />
            @if (newLead.controls.fullName.touched && newLead.controls.fullName.invalid) {
              <p class="mt-1 text-sm text-danger-700">اكتب اسم العميل، ٣ حروف على الأقل.</p>
            }
          </div>
          <div>
            <label class="label" for="phone">الموبايل</label>
            <input
              id="phone"
              class="field"
              formControlName="phone"
              placeholder="01xxxxxxxxx"
              dir="ltr"
              inputmode="tel"
            />
            @if (newLead.controls.phone.touched && newLead.controls.phone.invalid) {
              <p class="mt-1 text-sm text-danger-700">اكتب رقم موبايل صحيح.</p>
            }
          </div>
          <div>
            <label class="label" for="email">الإيميل (اختياري)</label>
            <input
              id="email"
              class="field"
              type="email"
              formControlName="email"
              dir="ltr"
              autocomplete="off"
            />
          </div>
          <div>
            <label class="label" for="propertyId">العقار اللي بيسأل عليه (اختياري)</label>
            <select id="propertyId" class="field" formControlName="propertyId">
              <option [ngValue]="0">بدون عقار محدد</option>
              @for (property of properties(); track property.id) {
                <option [ngValue]="property.id">
                  {{ property.referenceCode }} · {{ property.titleAr }}
                </option>
              }
            </select>
          </div>
          <div>
            <label class="label" for="sourceDetail">تفاصيل المصدر (اختياري)</label>
            <input
              id="sourceDetail"
              class="field"
              formControlName="sourceDetail"
              placeholder="مثال: معرض العقارات"
              autocomplete="off"
            />
          </div>
          <div>
            <label class="label" for="intent">الطلب</label>
            <select id="intent" class="field" formControlName="intent">
              <option value="buy">شراء</option>
              <option value="rent">إيجار</option>
              <option value="sell">بيع وحدة</option>
              <option value="invest">استثمار</option>
              <option value="other">أخرى</option>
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
            <input
              id="budgetMin"
              class="field"
              type="number"
              min="0"
              formControlName="budgetMin"
              inputmode="numeric"
            />
          </div>
          <div>
            <label class="label" for="budgetMax">الميزانية إلى</label>
            <input
              id="budgetMax"
              class="field"
              type="number"
              min="0"
              formControlName="budgetMax"
              inputmode="numeric"
            />
          </div>
          <div>
            <label class="label" for="bedroomsWanted">عدد الغرف</label>
            <input
              id="bedroomsWanted"
              class="field"
              type="number"
              min="0"
              formControlName="bedroomsWanted"
              inputmode="numeric"
            />
          </div>
          <div>
            <label class="label" for="newLeadAgent">المسؤول</label>
            <select id="newLeadAgent" class="field" formControlName="assignedAgentId">
              <option [ngValue]="0">بدون إسناد</option>
              @for (agent of agents(); track agent.id) {
                <option [ngValue]="agent.id">{{ agent.displayNameAr }}</option>
              }
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="label" for="requirements">الطلبات</label>
            <input
              id="requirements"
              class="field"
              formControlName="requirements"
              placeholder="مثال: ٣ غرف، الدور الثالث، قريب من المدارس"
            />
          </div>
          @if (newLeadError()) {
            <p class="text-sm text-danger-700 sm:col-span-2">{{ newLeadError() }}</p>
          }
          <div class="flex justify-end sm:col-span-2">
            <button type="submit" class="btn-primary" [disabled]="saving() || newLead.invalid">
              {{ saving() ? 'بنحفظ...' : 'احفظ العميل' }}
            </button>
          </div>
        </form>
      }

      <div class="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label class="label" for="q">بحث</label>
          <input
            id="q"
            class="field"
            type="search"
            placeholder="اسم، رقم، مرجع"
            [value]="query()"
            (input)="onQuery($event)"
          />
        </div>
        <div>
          <label class="label" for="stage">المرحلة</label>
          <select id="stage" class="field" [value]="stage()" (change)="onStage($event)">
            <option value="">كل المراحل</option>
            @for (option of stages; track option) {
              <option [value]="option">{{ label(option) }}</option>
            }
          </select>
        </div>
        <div>
          <label class="label" for="filterSource">المصدر</label>
          <select id="filterSource" class="field" [value]="source()" (change)="onSource($event)">
            <option value="">كل المصادر</option>
            @for (option of sources; track option.code) {
              <option [value]="option.code">{{ option.label }}</option>
            }
          </select>
        </div>
        <div>
          <label class="label" for="sort">الترتيب</label>
          <select id="sort" class="field" [value]="sort()" (change)="onSort($event)">
            <option value="newest">الأحدث</option>
            <option value="next_action">الإجراء التالي</option>
            <option value="updated">آخر تعديل</option>
          </select>
        </div>
        <label class="flex items-center gap-2 text-sm text-ink-700 sm:col-span-2 lg:col-span-4">
          <input
            type="checkbox"
            class="size-4 accent-[var(--color-accent-600)]"
            [checked]="onlyOpen()"
            (change)="onOnlyOpen($event)"
          />
          الطلبات المفتوحة بس (من غير المكسوبة والمغلقة)
        </label>
      </div>

      @if (error()) {
        <div
          class="card flex flex-wrap items-center justify-between gap-3 border-s-4 border-s-danger-700 p-3"
        >
          <p class="text-sm text-danger-700">{{ error() }}</p>
          <button type="button" class="btn-secondary" (click)="load()">جرّب تاني</button>
        </div>
      }

      @if (loading() && !page()) {
        <div class="card space-y-2 p-4">
          @for (row of [1, 2, 3, 4]; track row) {
            <div class="h-10 animate-pulse rounded-sm bg-ink-100"></div>
          }
        </div>
      } @else if (items().length === 0) {
        <div class="card p-8 text-center">
          <p class="font-display text-lg font-bold text-ink-900">مفيش عملاء مطابقين</p>
          <p class="mt-1 text-sm text-ink-600">
            {{
              query() || stage() || source()
                ? 'جرّب تمسح الفلاتر أو تغيّر كلمة البحث.'
                : 'أضف عميل يدوي، أو استقبل طلب من الموقع.'
            }}
          </p>
          @if (!showNew()) {
            <button type="button" class="btn-primary mt-4" (click)="toggleNew()">أضف عميل</button>
          }
        </div>
      } @else {
        <div class="card hidden overflow-x-auto md:block">
          <table class="table-dense w-full">
            <thead class="bg-ink-50 text-ink-600">
              <tr>
                <th scope="col">المرجع</th>
                <th scope="col">العميل</th>
                <th scope="col">الموبايل</th>
                <th scope="col">المرحلة</th>
                <th scope="col">الطلب</th>
                <th scope="col">العقار</th>
                <th scope="col">الإجراء التالي</th>
                <th scope="col">المسؤول</th>
              </tr>
            </thead>
            <tbody>
              @for (lead of items(); track lead.id) {
                <tr>
                  <td class="font-mono text-xs" dir="ltr">{{ lead.reference }}</td>
                  <td>
                    <a
                      [routerLink]="['/crm', lead.id]"
                      class="font-medium text-brand-800 hover:underline"
                      >{{ lead.contactName }}</a
                    >
                  </td>
                  <td>
                    <bdi class="numeric" dir="ltr">{{ phone(lead.phone) }}</bdi>
                  </td>
                  <td>
                    <span class="badge" [class]="stageClass(lead.stage)">{{
                      label(lead.stage)
                    }}</span>
                  </td>
                  <td class="text-xs">{{ intentLabel(lead.intent) }}</td>
                  <td class="font-mono text-xs" dir="ltr">{{ lead.propertyReference ?? '-' }}</td>
                  <td class="text-xs" [class.text-danger-700]="isOverdue(lead.nextActionAtUtc)">
                    {{ lead.nextActionAtUtc ? next(lead.nextActionAtUtc) : 'مفيش' }}
                  </td>
                  <td class="text-xs">{{ lead.assignedAgentName ?? 'غير مسند' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <ul class="space-y-3 md:hidden">
          @for (lead of items(); track lead.id) {
            <li class="card p-3">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <a
                    [routerLink]="['/crm', lead.id]"
                    class="block truncate font-semibold text-brand-800"
                    >{{ lead.contactName }}</a
                  >
                  <p class="text-xs text-ink-500">
                    <bdi class="numeric" dir="ltr">{{ lead.reference }}</bdi> ·
                    <bdi class="numeric" dir="ltr">{{ phone(lead.phone) }}</bdi>
                  </p>
                </div>
                <span class="badge" [class]="stageClass(lead.stage)">{{ label(lead.stage) }}</span>
              </div>
              <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-600">
                <span>{{ intentLabel(lead.intent) }}</span>
                @if (lead.propertyReference) {
                  <span dir="ltr">{{ lead.propertyReference }}</span>
                }
                <span [class.text-danger-700]="isOverdue(lead.nextActionAtUtc)">
                  {{ lead.nextActionAtUtc ? next(lead.nextActionAtUtc) : 'مفيش إجراء تالي' }}
                </span>
                <span>{{ lead.assignedAgentName ?? 'غير مسند' }}</span>
              </div>
            </li>
          }
        </ul>

        @if ((page()?.totalPages ?? 0) > 1) {
          <nav class="flex flex-wrap items-center justify-center gap-2" aria-label="ترقيم الصفحات">
            <button
              type="button"
              class="btn-secondary"
              [disabled]="page()!.page <= 1 || loading()"
              (click)="goTo(page()!.page - 1)"
            >
              السابق
            </button>
            <span class="text-sm text-ink-700">
              صفحة <bdi class="numeric">{{ n(page()!.page) }}</bdi> من
              <bdi class="numeric">{{ n(page()!.totalPages) }}</bdi>
            </span>
            <button
              type="button"
              class="btn-secondary"
              [disabled]="page()!.page >= page()!.totalPages || loading()"
              (click)="goTo(page()!.page + 1)"
            >
              التالي
            </button>
          </nav>
        }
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
    { code: 'other', label: 'أخرى' },
  ];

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

  readonly label = (stage: string) => STAGE_LABELS[stage as keyof typeof STAGE_LABELS] ?? stage;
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

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.currentPage = 1;
      this.load();
    }, 300);
  }

  onStage(event: Event): void {
    this.stage.set((event.target as HTMLSelectElement).value);
    this.currentPage = 1;
    this.load();
  }

  onSource(event: Event): void {
    this.source.set((event.target as HTMLSelectElement).value);
    this.currentPage = 1;
    this.load();
  }

  onSort(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value);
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
