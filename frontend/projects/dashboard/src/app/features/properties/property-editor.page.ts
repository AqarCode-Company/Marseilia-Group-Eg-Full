import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminApiService, SiteApiService } from '@marseilia/data-access';
import { ReferenceData } from '@marseilia/models';
import { HasUnsavedChanges } from '../../core/unsaved-changes.guard';

/**
 * Four steps, not thirty fields on one page. The pickers read from
 * GET /public/reference-data, so the codes the API accepts are the codes in the form:
 * no raw ids, no guessing which "6" means commercial.
 */
@Component({
  selector: 'marseilia-property-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="space-y-5">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">{{ id() ? 'تعديل عقار' : 'عقار جديد' }}</h1>
          <p class="text-sm text-ink-600">الحفظ بيعمل مسودة بكود مرجعي، وبعدها ترفع الصور من صفحة العقار.</p>
        </div>
        <a routerLink="/properties" class="btn-secondary">رجوع للقائمة</a>
      </header>

      <ol class="flex flex-wrap gap-2 text-sm" aria-label="خطوات الإضافة">
        @for (step of steps; track step.index) {
          <li>
            <button type="button" class="chip" [class.chip-active]="step.index === currentStep()" (click)="goTo(step.index)">
              {{ step.index + 1 }}. {{ step.label }}
            </button>
          </li>
        }
      </ol>

      <form class="card space-y-5 p-6" [formGroup]="form" (ngSubmit)="save()" novalidate>
        @switch (currentStep()) {
          @case (0) {
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label class="label" for="titleAr">عنوان العقار <span class="text-danger-700">مطلوب</span></label>
                <input id="titleAr" class="field" formControlName="titleAr" (input)="markDirty()" />
                @if (invalid('titleAr')) {
                  <p class="mt-1 text-sm text-danger-700">العنوان مطلوب، ٨ حروف على الأقل.</p>
                }
              </div>
              <div>
                <label class="label" for="propertyType">النوع</label>
                <select id="propertyType" class="field" formControlName="propertyType">
                  @for (type of reference()?.propertyTypes ?? [] ; track type.code) {
                    <option [value]="type.code">{{ type.labelAr }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="label" for="listingType">العرض</label>
                <select id="listingType" class="field" formControlName="listingType">
                  <option value="sale">بيع</option>
                  <option value="rent">إيجار</option>
                </select>
              </div>
            </div>
          }
          @case (1) {
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="label" for="locationId">المنطقة</label>
                <select id="locationId" class="field" formControlName="locationId">
                  <option [value]="0">اختر منطقة</option>
                  @for (location of reference()?.locations ?? []; track location.id) {
                    <option [value]="location.id">{{ location.nameAr }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="label" for="addressText">العنوان التفصيلي (داخلي فقط)</label>
                <input id="addressText" class="field" formControlName="addressText" />
              </div>
              <div>
                <label class="label" for="areaSqm">المساحة (م²)</label>
                <input id="areaSqm" class="field" type="number" formControlName="areaSqm" />
              </div>
              <div>
                <label class="label" for="bedrooms">عدد الغرف</label>
                <input id="bedrooms" class="field" type="number" formControlName="bedrooms" />
              </div>
              <div>
                <label class="label" for="bathrooms">عدد الحمامات</label>
                <input id="bathrooms" class="field" type="number" formControlName="bathrooms" />
              </div>
              <div>
                <label class="label" for="finishing">التشطيب</label>
                <select id="finishing" class="field" formControlName="finishing">
                  @for (option of reference()?.finishing ?? []; track option.code) {
                    <option [value]="option.code">{{ option.labelAr }}</option>
                  }
                </select>
              </div>
            </div>
            <p class="text-xs text-ink-500">العنوان التفصيلي مش بيظهر على الموقع أبداً، الموقع بيعرض الشارع فقط.</p>
          }
          @case (2) {
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="label" for="price">السعر (ج.م)</label>
                <input id="price" class="field" type="number" formControlName="price" />
              </div>
              <div>
                <label class="label" for="rentPeriod">دورة الإيجار</label>
                <select id="rentPeriod" class="field" formControlName="rentPeriod">
                  <option value="month">شهري</option>
                  <option value="year">سنوي</option>
                </select>
              </div>
              <div class="sm:col-span-2">
                <label class="label" for="descriptionAr">الوصف</label>
                <textarea id="descriptionAr" class="field" rows="4" formControlName="descriptionAr" (input)="markDirty()"></textarea>
              </div>
            </div>
            <p class="text-xs text-ink-500">لو السعر فاضي، الصفحة بتعرض "السعر عند الطلب" بدل صفر.</p>
          }
          @case (3) {
            <div class="space-y-2">
              <p class="text-sm text-ink-700">بعد الحفظ هتتحول لصفحة الصور وترفع منها. الصورة الأولى هي الرئيسية.</p>
              <p class="text-xs text-ink-500">التحويل لثلاث مقاسات WebP ومسح بيانات الموقع من الصورة بيحصل على السيرفر.</p>
            </div>
          }
        }

        @if (failure()) {
          <p class="rounded-sm bg-danger-50 px-3 py-2 text-sm text-danger-700">{{ failure() }}</p>
        }

        <div class="flex flex-wrap gap-2 border-t border-ink-100 pt-4">
          @if (currentStep() > 0) {
            <button type="button" class="btn-secondary" (click)="goTo(currentStep() - 1)">السابق</button>
          }
          @if (currentStep() < steps.length - 1) {
            <button type="button" class="btn-primary" (click)="goTo(currentStep() + 1)">التالي</button>
          } @else {
            <button type="submit" class="btn-primary" [disabled]="busy()">{{ busy() ? 'بنحفظ...' : 'حفظ' }}</button>
          }
          @if (dirty()) {
            <span class="self-center text-xs text-warning-700">فيه تعديلات مش محفوظة</span>
          }
        </div>
      </form>
    </section>
  `,
})
export class PropertyEditorPage implements HasUnsavedChanges {
  readonly id = input<string | null>(null);

  private readonly fb = inject(FormBuilder);
  private readonly admin = inject(AdminApiService);
  private readonly site = inject(SiteApiService);
  private readonly router = inject(Router);

  readonly steps = [
    { index: 0, label: 'الأساسيات' },
    { index: 1, label: 'الموقع والمواصفات' },
    { index: 2, label: 'السعر والوصف' },
    { index: 3, label: 'الصور' },
  ];

  readonly currentStep = signal(0);
  readonly dirty = signal(false);
  readonly busy = signal(false);
  readonly failure = signal<string | null>(null);
  readonly reference = signal<ReferenceData | null>(null);
  /** Set when an existing listing was loaded: PUT needs it back, unchanged. */
  readonly rowVersion = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    titleAr: ['', [Validators.required, Validators.minLength(8)]],
    propertyType: ['apartment'],
    listingType: ['sale'],
    locationId: [0],
    addressText: [''],
    areaSqm: [null as number | null],
    bedrooms: [null as number | null],
    bathrooms: [null as number | null],
    finishing: ['unknown'],
    price: [null as number | null],
    rentPeriod: ['month'],
    descriptionAr: [''],
  });

  constructor() {
    const id = Number(this.id());
    if (Number.isFinite(id) && id > 0) {
      this.admin.getProperty(id).subscribe({
        next: (property) => {
          this.rowVersion.set(property.rowVersion || null);
          this.form.patchValue({
            titleAr: property.titleAr,
            propertyType: property.propertyTypeCode,
            listingType: property.listingType,
            locationId: property.locationId,
            addressText: property.addressText ?? '',
            areaSqm: property.areaSqm,
            bedrooms: property.bedrooms,
            bathrooms: property.bathrooms,
            finishing: property.finishing,
            price: property.price,
            rentPeriod: property.rentPeriod ?? 'month',
            descriptionAr: property.descriptionAr ?? '',
          });
          this.dirty.set(false);
        },
        error: (error: { message?: string }) => this.failure.set(error.message ?? 'تعذر تحميل العقار للتعديل.'),
      });
    }

    this.site.referenceData().subscribe({
      next: (data) => {
        this.reference.set(data);
        if (data.finishing.length > 0) {
          this.form.patchValue({ finishing: data.finishing[0].code });
        }
      },
      error: () => this.failure.set('تعذر تحميل قوائم النوع والمناطق. الحفظ ممكن، لكن هتحتاج تختار النوع يدوياً.'),
    });
  }

  hasUnsavedChanges(): boolean {
    return this.dirty();
  }

  markDirty(): void {
    this.dirty.set(true);
  }

  invalid(control: 'titleAr'): boolean {
    const c = this.form.controls[control];
    return c.touched && c.invalid;
  }

  goTo(step: number): void {
    this.currentStep.set(Math.max(0, Math.min(this.steps.length - 1, step)));
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.currentStep.set(0);
      return;
    }

    const value = this.form.getRawValue();
    const payload = {
      titleAr: value.titleAr,
      titleEn: null,
      descriptionAr: value.descriptionAr || null,
      propertyType: value.propertyType,
      listingType: value.listingType,
      rentPeriod: value.listingType === 'rent' ? value.rentPeriod : null,
      locationId: Number(value.locationId) || null,
      addressText: value.addressText || null,
      areaSqm: value.areaSqm,
      bedrooms: value.bedrooms,
      bathrooms: value.bathrooms,
      finishing: value.finishing,
      price: value.price,
      amenities: [],
      assignedAgentId: null,
    };

    this.busy.set(true);
    this.failure.set(null);

    const id = Number(this.id());
    const existing = Number.isFinite(id) && id > 0;
    const work = existing
      ? this.admin.updateProperty(id, {
          ...payload,
          locationId: Number(value.locationId) || 0,
          rowVersion: this.rowVersion() ?? '',
        })
      : this.admin.createProperty(payload);

    work.subscribe({
      next: (saved) => {
        this.busy.set(false);
        this.dirty.set(false);
        void this.router.navigate(existing ? ['/properties'] : ['/properties', saved.id, 'media']);
      },
      error: (error: { message?: string }) => {
        this.busy.set(false);
        this.failure.set(error.message ?? 'تعذر حفظ العقار.');
      },
    });
  }
}
