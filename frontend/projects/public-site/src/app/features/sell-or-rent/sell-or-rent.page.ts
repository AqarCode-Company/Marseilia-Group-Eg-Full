import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InquiriesApiService } from '@marseilia/data-access';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { CreateInquiryResponse } from '@marseilia/models';
import { WhatsAppButtonComponent } from '@marseilia/ui';
import { arabicError, egyptianMobileValidator, trueValidator } from '@marseilia/util';
import { CONSENT_VERSION, OWNER_REQUEST_KIND } from '../../shared/inquiry-payload';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { newRequestId } from '../../shared/request-id';

@Component({
  selector: 'marseilia-sell-or-rent',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, WhatsAppButtonComponent, PublicPageHeaderComponent],
  templateUrl: './sell-or-rent.page.html',
})
export class SellOrRentPage {
  readonly i18n = inject(I18nService);
  private readonly api = inject(InquiriesApiService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly fb = inject(FormBuilder);

  readonly phone = this.store.phone;
  readonly sent = signal<CreateInquiryResponse | null>(null);
  readonly failure = signal<string | null>(null);
  readonly busy = signal(false);

  readonly form = this.fb.nonNullable.group({
    phone: ['', [Validators.required, egyptianMobileValidator()]],
    fullName: [''],
    message: [''],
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
          kind: OWNER_REQUEST_KIND,
          phone: value.phone,
          fullName: value.fullName || null,
          message: value.message || null,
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
