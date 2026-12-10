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
  templateUrl: './property-editor.page.html',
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
  readonly locationOptions = computed(() =>
    (this.reference()?.locations ?? []).map((location) => ({ value: location.id, label: location.nameAr })),
  );
  readonly agentOptions = computed(() =>
    this.agents().map((agent) => ({ value: agent.id, label: agent.displayNameAr })),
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
