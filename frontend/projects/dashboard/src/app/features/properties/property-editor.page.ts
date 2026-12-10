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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminApiService, SiteApiService } from '@marseilia/data-access';
import { AgentOption, AmenityOption, ReferenceData } from '@marseilia/models';
import { SelectFieldComponent } from '@marseilia/ui';
import { formatPrice } from '@marseilia/util';
import { HasUnsavedChanges } from '../../core/unsaved-changes.guard';

/**
 * Create and edit a listing, in four steps rather than thirty fields on one page.
 *
 * The pickers read from GET /public/reference-data, so the codes the API accepts are the
 * codes in the form: no raw ids, no guessing which "6" means commercial. The property type
 * is locked while editing because the API refuses to change it after creation (the type is
 * part of the listing's identity and its slug).
 */
@Component({
  selector: 'marseilia-property-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, SelectFieldComponent],
  template: `
    <section class="space-y-5">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-bold text-ink-900">
            {{ editing() ? 'تعديل عقار' : 'عقار جديد' }}
          </h1>
          <p class="text-sm text-ink-600">
            @if (editing()) {
              التعديل بيتسجل بتاريخه ومين عمله، وتغيير السعر بيدخل في تاريخ الأسعار.
            } @else {
              الحفظ بيعمل مسودة بكود مرجعي، وبعدها ترفع الصور من صفحة العقار.
            }
          </p>
        </div>
        <div class="flex gap-2">
          @if (editing()) {
            <a [routerLink]="['/properties', id(), 'media']" class="btn-secondary">الصور</a>
          }
          <a routerLink="/properties" class="btn-secondary">رجوع للقائمة</a>
        </div>
      </header>

      @if (loading()) {
        <div class="card space-y-3 p-6">
          <div class="h-6 w-40 animate-pulse rounded-sm bg-ink-100"></div>
          <div class="h-24 animate-pulse rounded-sm bg-ink-100"></div>
        </div>
      } @else {
        <ol class="flex flex-wrap gap-2 text-sm" aria-label="خطوات الإضافة">
          @for (step of steps; track step.index) {
            <li>
              <button
                type="button"
                class="chip"
                [class.chip-active]="step.index === currentStep()"
                [attr.aria-current]="step.index === currentStep() ? 'step' : null"
                (click)="goTo(step.index)"
              >
                {{ step.index + 1 }}. {{ step.label }}
              </button>
            </li>
          }
        </ol>

        <form class="card space-y-5 p-4 sm:p-6" [formGroup]="form" (ngSubmit)="save()" novalidate>
          @switch (currentStep()) {
            @case (0) {
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <label class="label" for="titleAr"
                    >عنوان العقار <span class="text-danger-700">مطلوب</span></label
                  >
                  <input id="titleAr" class="field" formControlName="titleAr" autocomplete="off" />
                  @if (invalid('titleAr')) {
                    <p class="mt-1 text-sm text-danger-700">العنوان مطلوب، ٨ حروف على الأقل.</p>
                  }
                </div>
                <div>
                  <marseilia-select
                    id="propertyType"
                    label="النوع"
                    formControlName="propertyType"
                    [disabled]="editing()"
                    [options]="propertyTypeOptions()"
                  />
                  @if (editing()) {
                    <p class="mt-1 text-xs text-ink-500">
                      النوع مينفعش يتغير بعد الإنشاء: لو غلط، اعمل عقار جديد.
                    </p>
                  }
                </div>
                <div>
                  <marseilia-select
                    id="listingType"
                    label="العرض"
                    formControlName="listingType"
                    [options]="listingTypeOptions"
                  />
                </div>
                @if (form.controls.listingType.value === 'rent') {
                  <div>
                    <marseilia-select
                      id="rentPeriod"
                      label="دورة الإيجار"
                      formControlName="rentPeriod"
                      [options]="rentPeriodOptions"
                    />
                  </div>
                }
                <div class="sm:col-span-2">
                  <label class="label" for="titleEn">العنوان بالإنجليزي (اختياري)</label>
                  <input
                    id="titleEn"
                    class="field"
                    formControlName="titleEn"
                    dir="ltr"
                    autocomplete="off"
                  />
                </div>
                <div class="sm:col-span-2 border-t border-line pt-4">
                  <p class="text-sm font-semibold text-ink-900">صاحب الوحدة</p>
                  <p class="mt-1 text-xs text-ink-500">
                    الرقم هو اللي بيربط العقارات ببعضها: نفس الرقم على أكتر من وحدة بيفضل لنفس
                    الشخص. البيانات دي داخلية ومش بتظهر على الموقع.
                  </p>
                </div>
                <div>
                  <label class="label" for="ownerName">اسم المالك</label>
                  <input
                    id="ownerName"
                    class="field"
                    formControlName="ownerName"
                    autocomplete="off"
                  />
                </div>
                <div>
                  <label class="label" for="ownerPhone">موبايل المالك</label>
                  <input
                    id="ownerPhone"
                    class="field"
                    formControlName="ownerPhone"
                    inputmode="tel"
                    dir="ltr"
                    autocomplete="off"
                    placeholder="01xxxxxxxxx"
                  />
                  @if (ownerPhoneMissingName()) {
                    <p class="mt-1 text-sm text-danger-700">
                      اكتب اسم المالك مع الرقم، أو سيب الاتنين فاضيين.
                    </p>
                  }
                </div>
              </div>
            }
            @case (1) {
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="locationId">المنطقة</label>
                  <select id="locationId" class="field" formControlName="locationId">
                    <option [ngValue]="0">اختر منطقة</option>
                    @for (location of reference()?.locations ?? []; track location.id) {
                      <option [ngValue]="location.id">{{ location.nameAr }}</option>
                    }
                  </select>
                  @if (invalid('locationId')) {
                    <p class="mt-1 text-sm text-danger-700">
                      اختار المنطقة، هي اللي بتظهر على الموقع.
                    </p>
                  }
                </div>
                <div>
                  <label class="label" for="addressText">العنوان التفصيلي (داخلي فقط)</label>
                  <input
                    id="addressText"
                    class="field"
                    formControlName="addressText"
                    autocomplete="off"
                  />
                </div>
                <div>
                  <label class="label" for="areaSqm">المساحة (م²)</label>
                  <input
                    id="areaSqm"
                    class="field"
                    type="number"
                    min="1"
                    step="1"
                    formControlName="areaSqm"
                    inputmode="numeric"
                  />
                </div>
                <div>
                  <label class="label" for="bedrooms">عدد الغرف</label>
                  <input
                    id="bedrooms"
                    class="field"
                    type="number"
                    min="0"
                    max="20"
                    formControlName="bedrooms"
                    inputmode="numeric"
                  />
                </div>
                <div>
                  <label class="label" for="bathrooms">عدد الحمامات</label>
                  <input
                    id="bathrooms"
                    class="field"
                    type="number"
                    min="0"
                    max="20"
                    formControlName="bathrooms"
                    inputmode="numeric"
                  />
                </div>
                <div>
                  <label class="label" for="floor">الدور</label>
                  <input
                    id="floor"
                    class="field"
                    type="number"
                    formControlName="floor"
                    inputmode="numeric"
                  />
                </div>
                <div>
                  <label class="label" for="floorsTotal">عدد أدوار المبنى</label>
                  <input
                    id="floorsTotal"
                    class="field"
                    type="number"
                    min="1"
                    formControlName="floorsTotal"
                    inputmode="numeric"
                  />
                </div>
                <div>
                  <marseilia-select
                    id="finishing"
                    label="التشطيب"
                    formControlName="finishing"
                    [options]="finishingOptions()"
                  />
                </div>
                <div>
                  <marseilia-select
                    id="deliveryStatus"
                    label="حالة التسليم"
                    formControlName="deliveryStatus"
                    emptyLabel="غير محدد"
                    [options]="deliveryStatusOptions"
                  />
                </div>
                <div class="sm:col-span-2">
                  <p class="text-sm font-semibold text-ink-900">المميزات</p>
                  <p class="mt-1 text-xs text-ink-500">
                    اللي تختاره هنا هو اللي هيفضل على العقار بعد الحفظ، وشيل العلامة بيمسح الميزة.
                  </p>
                  @if (amenities().length === 0) {
                    <p class="mt-2 text-xs text-ink-500">قائمة المميزات مش محمّلة دلوقتي.</p>
                  } @else {
                    <div class="mt-2 grid gap-2 sm:grid-cols-2">
                      @for (amenity of amenities(); track amenity.code) {
                        <label class="flex items-center gap-2 text-sm text-ink-800">
                          <input
                            type="checkbox"
                            class="size-4"
                            [checked]="hasAmenity(amenity.code)"
                            (change)="toggleAmenity(amenity.code, $any($event.target).checked)"
                          />
                          {{ amenity.labelAr }}
                        </label>
                      }
                    </div>
                  }
                </div>
                <div>
                  <label class="label" for="assignedAgentId">المسؤول عن العقار</label>
                  <select id="assignedAgentId" class="field" formControlName="assignedAgentId">
                    <option [ngValue]="0">مش متسند لحد</option>
                    @for (agent of agents(); track agent.id) {
                      <option [ngValue]="agent.id">{{ agent.displayNameAr }}</option>
                    }
                  </select>
                  <p class="mt-1 text-xs text-ink-500">اللي بيمسك المتابعة على العقار ده.</p>
                </div>
                @if (projectId()) {
                  <div class="sm:col-span-2">
                    <p class="text-xs text-ink-500">
                      العقار مربوط بمشروع مسجل، والربط بيتحفظ زي ما هو مع كل حفظ.
                    </p>
                  </div>
                }
                <div class="sm:col-span-2 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label class="label" for="latitude">خط العرض</label>
                    <input
                      id="latitude"
                      class="field"
                      type="number"
                      step="0.000001"
                      formControlName="latitude"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label class="label" for="longitude">خط الطول</label>
                    <input
                      id="longitude"
                      class="field"
                      type="number"
                      step="0.000001"
                      formControlName="longitude"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>
              <p class="text-xs text-ink-500">
                العنوان التفصيلي مش بيظهر على الموقع أبداً، الموقع بيعرض الشارع فقط.
              </p>
            }
            @case (2) {
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="price">السعر (ج.م)</label>
                  <input
                    id="price"
                    class="field"
                    type="number"
                    min="0"
                    step="1000"
                    formControlName="price"
                    inputmode="numeric"
                  />
                  <p class="mt-1 text-xs text-ink-500">
                    لو السعر فاضي، الموقع بيعرض "السعر عند الطلب" بدل صفر. السعر الحالي:
                    <bdi class="numeric">{{ priceLabel() }}</bdi>
                  </p>
                </div>
                <div class="sm:col-span-2">
                  <label class="label" for="descriptionAr">الوصف</label>
                  <textarea
                    id="descriptionAr"
                    class="field"
                    rows="6"
                    formControlName="descriptionAr"
                  ></textarea>
                </div>
              </div>
            }
            @case (3) {
              <div class="space-y-3">
                @if (editing()) {
                  <p class="text-sm text-ink-700">
                    الصور بتترفع من صفحة الصور: أول صورة هي اللي بتظهر في الكارت ومعاينة واتساب.
                  </p>
                  <a [routerLink]="['/properties', id(), 'media']" class="btn-primary"
                    >افتح صفحة الصور</a
                  >
                } @else {
                  <p class="text-sm text-ink-700">
                    احفظ العقار الأول، وبعدها هتتحول لصفحة الصور على طول. التحويل لثلاث مقاسات WebP
                    ومسح بيانات الموقع من الصورة بيحصل على السيرفر.
                  </p>
                }
              </div>
            }
          }

          @if (failure()) {
            <div class="rounded-sm bg-danger-50 px-3 py-2">
              <p class="text-sm text-danger-700">{{ failure() }}</p>
              @if (conflict()) {
                <button type="button" class="btn-secondary mt-2" (click)="reload()">
                  حمّل آخر نسخة
                </button>
              }
            </div>
          }

          <div class="flex flex-wrap items-center gap-2 border-t border-line pt-4">
            @if (currentStep() > 0) {
              <button type="button" class="btn-secondary" (click)="goTo(currentStep() - 1)">
                السابق
              </button>
            }
            @if (currentStep() < steps.length - 1) {
              <button type="button" class="btn-primary" (click)="goTo(currentStep() + 1)">
                التالي
              </button>
            }
            <button type="submit" class="btn-primary" [disabled]="busy()">
              {{ busy() ? 'بنحفظ...' : editing() ? 'حفظ التعديل' : 'حفظ وإنشاء' }}
            </button>
            @if (dirty()) {
              <span class="text-xs text-warning-700">فيه تعديلات مش محفوظة</span>
            }
            @if (notice()) {
              <span class="text-xs text-success-600">{{ notice() }}</span>
            }
          </div>
        </form>
      }
    </section>
  `,
})
export class PropertyEditorPage implements HasUnsavedChanges, OnInit {
  readonly id = input<string | null>(null);
  private readonly route = inject(ActivatedRoute);

  private readonly fb = inject(FormBuilder);
  private readonly admin = inject(AdminApiService);
  private readonly site = inject(SiteApiService);
  private readonly router = inject(Router);

  readonly steps = [
    { index: 0, label: 'الأساسيات' },
    { index: 1, label: 'الموقع والمواصفات' },
    { index: 2, label: 'السعر والوصف' },
    { index: 3, label: 'الصور' }];

  readonly currentStep = signal(0);
  readonly dirty = signal(false);
  readonly busy = signal(false);
  readonly loading = signal(false);
  readonly failure = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly conflict = signal(false);
  readonly reference = signal<ReferenceData | null>(null);
  readonly agents = signal<AgentOption[]>([]);
  /**
   * The project the listing is attached to. There is no picker here yet, so the value is carried
   * from the loaded listing back into every save: the update request writes the project on each
   * save, and sending null would detach a listing the office attached earlier.
   */
  readonly projectId = signal<number | null>(null);
  /** Every amenity a listing can carry, and the ones this listing carries now. */
  readonly amenities = signal<AmenityOption[]>([]);
  readonly selectedAmenities = signal<string[]>([]);
  readonly rowVersion = signal<string>('');
  /** Set from the route in ngOnInit: an input is undefined while the constructor runs. */
  private readonly routeId = signal(0);
  readonly editing = computed(() => this.routeId() > 0);

  readonly propertyTypeOptions = computed(() =>
    (this.reference()?.propertyTypes ?? []).map((type) => ({ value: type.code, label: type.labelAr })),
  );
  readonly finishingOptions = computed(() =>
    (this.reference()?.finishing ?? []).map((option) => ({ value: option.code, label: option.labelAr })),
  );
  readonly listingTypeOptions = [
    { value: 'sale', label: 'بيع' },
    { value: 'rent', label: 'إيجار' },
  ];
  readonly rentPeriodOptions = [
    { value: 'month', label: 'شهري' },
    { value: 'year', label: 'سنوي' },
  ];
  readonly deliveryStatusOptions = [
    { value: 'ready', label: 'جاهز للاستلام' },
    { value: 'semi_finished', label: 'نصف تشطيب' },
    { value: 'off_plan', label: 'على الخريطة' },
  ];

  readonly form = this.fb.group({
    titleAr: ['', [Validators.required, Validators.minLength(8)]],
    titleEn: [''],
    propertyType: ['apartment', [Validators.required]],
    listingType: ['sale'],
    rentPeriod: ['month'],
    locationId: [0, [Validators.required, Validators.min(1)]],
    addressText: [''],
    areaSqm: [null as number | null],
    bedrooms: [null as number | null],
    bathrooms: [null as number | null],
    floor: [null as number | null],
    floorsTotal: [null as number | null],
    finishing: ['unknown'],
    deliveryStatus: [''],
    assignedAgentId: [0],
    latitude: [null as number | null],
    longitude: [null as number | null],
    price: [null as number | null],
    descriptionAr: [''],
    ownerName: [''],
    ownerPhone: [''],
  });

  ngOnInit(): void {
    const raw = this.id() ?? this.route.snapshot.paramMap.get('id');
    const id = Number(raw);
    this.routeId.set(Number.isFinite(id) && id > 0 ? id : 0);

    this.form.valueChanges.subscribe(() => {
      if (!this.loading()) this.dirty.set(true);
    });

    this.site.referenceData().subscribe({
      next: (data) => {
        this.reference.set(data);
        // Defaults from the reference lists are not a user edit: emitEvent false keeps the
        // "unsaved changes" guard honest on a form nobody has touched yet.
        if (!this.editing() && data.finishing.length > 0 && !this.form.controls.finishing.value) {
          this.form.patchValue({ finishing: data.finishing[0].code }, { emitEvent: false });
        }
        if (!this.editing() && data.propertyTypes.length > 0) {
          this.form.patchValue({ propertyType: data.propertyTypes[0].code }, { emitEvent: false });
        }
      },
      error: () =>
        this.failure.set(
          'تعذر تحميل قوائم النوع والمناطق. الحفظ ممكن، لكن هتحتاج تختار النوع والمنطقة يدوياً.',
        ),
    });

    this.admin.amenityOptions().subscribe({
      next: (list) => this.amenities.set(list),
      error: () => this.amenities.set([]),
    });

    this.admin.agents().subscribe({
      next: (list) => this.agents.set(list),
      // A failed agent list costs the picker, not the save: the listing keeps whoever it has.
      error: () => this.agents.set([]),
    });

    if (this.editing()) this.reload();
  }

  hasUnsavedChanges(): boolean {
    return this.dirty() && !this.busy();
  }

  /** A method, not a computed: the control's value is not a signal, and the input event
   *  already runs change detection, so this reads correctly on every keystroke. */
  priceLabel(): string {
    return formatPrice(this.form.controls.price.value ?? null);
  }

  hasAmenity(code: string): boolean {
    return this.selectedAmenities().includes(code);
  }

  toggleAmenity(code: string, checked: boolean): void {
    const current = this.selectedAmenities().filter((existing) => existing !== code);
    this.selectedAmenities.set(checked ? [...current, code] : current);
    // The checkbox is not a form control, so the unsaved-changes guard has to hear about it here.
    this.dirty.set(true);
  }

  /** A phone with no name cannot become a contact, so the form asks for the pair. */
  ownerPhoneMissingName(): boolean {
    const phone = (this.form.controls.ownerPhone.value ?? '').trim();
    const name = (this.form.controls.ownerName.value ?? '').trim();
    return phone.length > 0 && name.length === 0;
  }

  invalid(control: 'titleAr' | 'locationId'): boolean {
    const c = this.form.controls[control];
    return c.touched && c.invalid;
  }

  goTo(step: number): void {
    this.currentStep.set(Math.max(0, Math.min(this.steps.length - 1, step)));
  }

  reload(): void {
    const id = this.routeId();
    if (id <= 0) return;

    this.loading.set(true);
    this.failure.set(null);
    this.admin.getProperty(id).subscribe({
      next: (property) => {
        this.loading.set(false);
        this.rowVersion.set(property.rowVersion || '');
        this.projectId.set(property.projectId ?? null);
        this.selectedAmenities.set([...(property.amenities ?? [])]);
        this.form.patchValue(
          {
            titleAr: property.titleAr,
            titleEn: property.titleEn ?? '',
            propertyType: property.propertyTypeCode,
            listingType: property.listingType,
            rentPeriod: property.rentPeriod ?? 'month',
            locationId: property.locationId,
            addressText: property.addressText ?? '',
            areaSqm: property.areaSqm,
            bedrooms: property.bedrooms,
            bathrooms: property.bathrooms,
            floor: property.floor,
            floorsTotal: property.floorsTotal,
            finishing: property.finishing,
            deliveryStatus: property.deliveryStatus ?? '',
            assignedAgentId: property.assignedAgentId ?? 0,
            latitude: property.latitude,
            longitude: property.longitude,
            price: property.price,
            descriptionAr: property.descriptionAr ?? '',
            ownerName: property.ownerContactName ?? '',
            ownerPhone: property.ownerContactPhone ?? '',
          },
          { emitEvent: false },
        );
        this.form.controls.propertyType.disable({ emitEvent: false });
        this.dirty.set(false);
        this.conflict.set(false);
      },
      error: (error: { message?: string }) => {
        this.loading.set(false);
        this.failure.set(error.message ?? 'تعذر تحميل العقار للتعديل.');
      },
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.form.controls.titleAr.invalid) this.currentStep.set(0);
      else if (this.form.controls.locationId.invalid) this.currentStep.set(1);
      return;
    }

    if (this.ownerPhoneMissingName()) {
      this.currentStep.set(0);
      this.form.controls.ownerName.markAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const number = (input: number | null) =>
      input === null || Number.isNaN(Number(input)) ? null : Number(input);

    const payload = {
      titleAr: value.titleAr ?? '',
      titleEn: value.titleEn || null,
      descriptionAr: value.descriptionAr || null,
      propertyType: value.propertyType ?? 'apartment',
      listingType: value.listingType ?? 'sale',
      rentPeriod: value.listingType === 'rent' ? value.rentPeriod : null,
      locationId: Number(value.locationId) || 0,
      addressText: value.addressText || null,
      latitude: number(value.latitude),
      longitude: number(value.longitude),
      areaSqm: number(value.areaSqm),
      bedrooms: number(value.bedrooms),
      bathrooms: number(value.bathrooms),
      floor: number(value.floor),
      floorsTotal: number(value.floorsTotal),
      finishing: value.finishing || 'unknown',
      deliveryStatus: value.deliveryStatus || null,
      projectId: this.projectId(),
      assignedAgentId: Number(value.assignedAgentId) || null,
      amenities: this.selectedAmenities(),
      ownerContact: value.ownerPhone
        ? { fullName: (value.ownerName ?? '').trim(), phone: (value.ownerPhone ?? '').trim() }
        : null,
      price: number(value.price),
    };

    this.busy.set(true);
    this.failure.set(null);
    this.notice.set(null);
    this.conflict.set(false);

    const id = this.routeId();
    const existing = id > 0;

    const work = existing
      ? this.admin.updateProperty(id, { ...payload, rowVersion: this.rowVersion() })
      : this.admin.createProperty(payload);

    work.subscribe({
      next: (saved) => {
        this.busy.set(false);
        this.dirty.set(false);
        if (existing) {
          this.rowVersion.set(saved.rowVersion || this.rowVersion());
          this.notice.set('التعديل اتحفظ.');
        } else {
          void this.router.navigate(['/properties', saved.id, 'media']);
        }
      },
      error: (error: { status?: number; message?: string }) => {
        this.busy.set(false);
        this.conflict.set(error.status === 409);
        this.failure.set(error.message ?? 'تعذر حفظ العقار.');
      },
    });
  }
}
