import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InquiriesApiService } from '@marseilia/data-access';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { CreateInquiryResponse } from '@marseilia/models';
import { WhatsAppButtonComponent } from '@marseilia/ui';
import { arabicError, egyptianMobileValidator, trueValidator } from '@marseilia/util';
import { newRequestId } from '../../shared/request-id';
import { CONSENT_VERSION, OWNER_REQUEST_KIND } from '../../shared/inquiry-payload';

@Component({
  selector: 'marseilia-sell-or-rent',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, WhatsAppButtonComponent],
  template: `
    <section class="container-page grid gap-10 py-12 lg:grid-cols-2">
      <div class="space-y-4">
        <h1 class="font-display text-3xl font-bold text-ink-900">
          {{ i18n.t('اعرض عقارك للبيع أو الإيجار') }}
        </h1>
        <p class="max-w-prose text-ink-600">
          {{
            i18n.t(
              'ابعت بيانات أساسية، وهنكلمك في نفس يوم العمل. العرض نفسه بدون رسوم، والعمولة بتتفق كتابةً قبل أي معاينة جدية.'
            )
          }}
        </p>
        <marseilia-whatsapp-button
          [phone]="phone()"
          message="السلام عليكم، عندي عقار أعرضه."
          [label]="i18n.t('كلمنا واتساب بدل الفورم')"
        />
      </div>

      <div class="card p-6">
        @if (sent(); as response) {
          <div class="space-y-3">
            <h2 class="text-lg font-semibold text-ink-900">{{ i18n.t('وصلنا طلبك') }}</h2>
            <p class="text-sm text-ink-700">
              {{ i18n.t('رقم الطلب') }}: <bdi class="numeric">{{ response.inquiryReference }}</bdi>
            </p>
            <p class="text-sm text-ink-600">{{ response.expectedResponseAr }}</p>
          </div>
        } @else {
          <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div>
              <label class="label" for="phone"
                >{{ i18n.t('رقم الموبايل') }}
                <span class="text-danger-700">{{ i18n.t('مطلوب') }}</span></label
              >
              <input
                id="phone"
                class="field"
                type="tel"
                inputmode="tel"
                formControlName="phone"
                autocomplete="tel"
              />
              @if (error('phone'); as message) {
                <p class="mt-1 text-sm text-danger-700">{{ message }}</p>
              }
            </div>

            <div>
              <label class="label" for="fullName">{{ i18n.t('الاسم') }}</label>
              <input id="fullName" class="field" formControlName="fullName" autocomplete="name" />
            </div>

            <div>
              <label class="label" for="message">{{ i18n.t('بيانات العقار') }}</label>
              <textarea
                id="message"
                class="field"
                rows="3"
                formControlName="message"
                [placeholder]="i18n.t('مثال: شقة ١٢٠ متر، شارع الإنتاج، الدور الثالث.')"
              ></textarea>
            </div>

            <div class="flex items-start gap-2">
              <input id="consent" type="checkbox" class="mt-1" formControlName="consent" />
              <label for="consent" class="text-sm text-ink-700">
                {{ i18n.t('موافق إن المكتب يتواصل معايا على الرقم ده بخصوص العرض.') }}
                <span class="text-danger-700">{{ i18n.t('مطلوب') }}</span>
              </label>
            </div>
            @if (error('consent')) {
              <p class="text-sm text-danger-700">
                {{ i18n.t('لازم توافق على التواصل قبل الإرسال.') }}
              </p>
            }

            @if (failure()) {
              <p class="rounded-sm bg-danger-50 px-3 py-2 text-sm text-danger-700">
                {{ failure() }}
              </p>
            }

            <button type="submit" class="btn-primary w-full" [disabled]="busy()">
              {{ busy() ? i18n.t('بنرسل...') : i18n.t('ابعت العرض') }}
            </button>
          </form>
        }
      </div>
    </section>
  `,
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
