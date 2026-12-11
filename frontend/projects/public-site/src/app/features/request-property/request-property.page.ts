import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InquiriesApiService } from '@marseilia/data-access';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { CreateInquiryResponse, ListingType } from '@marseilia/models';
import { SelectFieldComponent, SelectOption, WhatsAppButtonComponent } from '@marseilia/ui';
import { arabicError, egyptianMobileValidator, trueValidator } from '@marseilia/util';
import { CONSENT_VERSION, requestKind } from '../../shared/inquiry-payload';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { newRequestId } from '../../shared/request-id';

@Component({
  selector: 'marseilia-request-property',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, SelectFieldComponent, WhatsAppButtonComponent, PublicPageHeaderComponent],
  templateUrl: './request-property.page.html',
})
export class RequestPropertyPage {
  readonly i18n = inject(I18nService);
  private readonly api = inject(InquiriesApiService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly fb = inject(FormBuilder);

  readonly reference = input<string | null>(null);
  readonly phone = this.store.phone;
  readonly sent = signal<CreateInquiryResponse | null>(null);
  readonly failure = signal<string | null>(null);
  readonly busy = signal(false);
  readonly listingOptions: readonly SelectOption[] = [
    { value: 'sale', label: this.i18n.t('شراء') },
    { value: 'rent', label: this.i18n.t('إيجار') },
  ];

  readonly form = this.fb.nonNullable.group({
    phone: ['', [Validators.required, egyptianMobileValidator()]],
    fullName: [''],
    listingType: ['sale' as ListingType],
    budgetMin: [null as number | null],
    budgetMax: [null as number | null],
    consent: [false, [trueValidator()]],
  });

  error(control: 'phone' | 'consent'): string | null {
    const c = this.form.controls[control];
    return c.touched && c.errors ? arabicError(c.errors) : null;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    const value = this.form.getRawValue();
    this.api
      .submit(
        {
          kind: requestKind(this.reference()),
          propertyReference: this.reference(),
          phone: value.phone,
          fullName: value.fullName || null,
          budgetMin: value.budgetMin,
          budgetMax: value.budgetMax,
          consent: value.consent,
          source: 'website_form',
          consentVersion: CONSENT_VERSION,
        },
        newRequestId(),
      )
      .subscribe({
        next: (response) => {
          this.busy.set(false);
          this.sent.set(response);
        },
        error: (error: { message?: string }) => {
          this.busy.set(false);
          this.failure.set(this.i18n.t(error.message ?? 'تعذر إرسال الطلب. جرّب تاني.'));
        },
      });
  }
}
