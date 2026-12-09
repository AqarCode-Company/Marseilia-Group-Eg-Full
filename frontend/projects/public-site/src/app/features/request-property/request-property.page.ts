import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InquiriesApiService } from '@marseilia/data-access';
import { SiteBootstrapStore } from '@marseilia/content';
import { CreateInquiryResponse, ListingType } from '@marseilia/models';
import { WhatsAppButtonComponent } from '@marseilia/ui';
import { arabicError, egyptianMobileValidator, trueValidator } from '@marseilia/util';

@Component({
  selector: 'marseilia-request-property',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, WhatsAppButtonComponent],
  template: `
    <section class="container-page grid gap-10 py-12 lg:grid-cols-[1fr_22rem]">
      <div class="max-w-prose space-y-4">
        <h1 class="font-display text-3xl font-bold text-ink-900">اطلب عقار</h1>
        <p class="text-ink-600">
          قوللنا بتدور على إيه بالظبط، وهنكلمك بالمتاح اللي يناسب. لو مستعجل، واتساب أسرع.
        </p>
        <marseilia-whatsapp-button [phone]="phone()" message="السلام عليكم، بدور على عقار." />

        <div class="card space-y-2 p-5 text-sm text-ink-600">
          <p class="font-semibold text-ink-900">اللي بيحصل بعد الإرسال</p>
          <p>١. بنسجل الطلب برقم مرجعي.</p>
          <p>٢. مسؤول واحد بيتواصل معاك على الرقم اللي كتبته.</p>
          <p>٣. لو مفيش مناسب، بنقولك بصراحة بدل ما نضيع وقتك.</p>
        </div>
      </div>

      <div class="card h-fit p-6">
        @if (sent(); as response) {
          <div class="space-y-3">
            <h2 class="text-lg font-semibold text-ink-900">تم</h2>
            <p class="text-sm text-ink-700">رقم الطلب: <bdi class="numeric">{{ response.inquiryReference }}</bdi></p>
            <p class="text-sm text-ink-600">{{ response.expectedResponseAr }}</p>
          </div>
        } @else {
          <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            @if (reference()) {
              <p class="rounded-sm bg-brand-50 px-3 py-2 text-sm text-brand-800">
                بخصوص العقار كود <bdi class="numeric">{{ reference() }}</bdi>
              </p>
            }

            <div>
              <label class="label" for="phone">رقم الموبايل <span class="text-danger-700">مطلوب</span></label>
              <input id="phone" class="field" type="tel" inputmode="tel" formControlName="phone" autocomplete="tel" />
              @if (error('phone'); as message) {
                <p class="mt-1 text-sm text-danger-700">{{ message }}</p>
              }
            </div>

            <div>
              <label class="label" for="fullName">الاسم</label>
              <input id="fullName" class="field" formControlName="fullName" autocomplete="name" />
            </div>

            <div>
              <label class="label" for="listingType">بتبحث عن</label>
              <select id="listingType" class="field" formControlName="listingType">
                <option value="sale">شراء</option>
                <option value="rent">إيجار</option>
              </select>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label" for="budgetMin">ميزانية من</label>
                <input id="budgetMin" class="field" type="number" inputmode="numeric" formControlName="budgetMin" />
              </div>
              <div>
                <label class="label" for="budgetMax">لحد</label>
                <input id="budgetMax" class="field" type="number" inputmode="numeric" formControlName="budgetMax" />
              </div>
            </div>

            <div class="flex items-start gap-2">
              <input id="consent" type="checkbox" class="mt-1" formControlName="consent" />
              <label for="consent" class="text-sm text-ink-700">
                موافق إن المكتب يتواصل معايا على الرقم ده. <span class="text-danger-700">مطلوب</span>
              </label>
            </div>
            @if (error('consent')) {
              <p class="text-sm text-danger-700">لازم توافق على التواصل قبل الإرسال.</p>
            }

            @if (failure()) {
              <p class="rounded-sm bg-danger-50 px-3 py-2 text-sm text-danger-700">{{ failure() }}</p>
            }

            <button type="submit" class="btn-primary w-full" [disabled]="busy()">
              {{ busy() ? 'بنرسل...' : 'ابعت الطلب' }}
            </button>
          </form>
        }
      </div>
    </section>
  `,
})
export class RequestPropertyPage {
  private readonly api = inject(InquiriesApiService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly fb = inject(FormBuilder);

  /** Filled from the query string when the visitor came from a listing. */
  readonly reference = input<string | null>(null);

  readonly phone = this.store.phone;
  readonly sent = signal<CreateInquiryResponse | null>(null);
  readonly failure = signal<string | null>(null);
  readonly busy = signal(false);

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
          kind: this.reference() ? 'property_enquiry' : 'general',
          propertyReference: this.reference(),
          phone: value.phone,
          fullName: value.fullName || null,
          budgetMin: value.budgetMin,
          budgetMax: value.budgetMax,
          consent: value.consent,
          source: 'website_form',
        },
        crypto.randomUUID(),
      )
      .subscribe({
        next: (response) => {
          this.busy.set(false);
          this.sent.set(response);
        },
        error: (error: { message?: string }) => {
          this.busy.set(false);
          this.failure.set(error.message ?? 'تعذر إرسال الطلب. جرّب تاني.');
        },
      });
  }
}
