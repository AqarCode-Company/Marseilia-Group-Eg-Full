import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { WhatsAppButtonComponent } from '@marseilia/ui';
import { formatEgyptianPhone } from '@marseilia/util';

@Component({
  selector: 'marseilia-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, WhatsAppButtonComponent],
  template: `
    <section class="container-page grid gap-10 py-12 lg:grid-cols-2">
      <div class="space-y-4">
        <h1 class="font-display text-3xl font-bold text-ink-900">تواصل معنا</h1>
        <p class="max-w-prose text-ink-600">
          المكالمة أسرع حاجة. لو مش بترد، ابعت واتساب وهنرجعلك.
        </p>

        <dl class="card divide-y divide-ink-100 p-2 text-sm">
          @if (mobile()) {
            <div class="flex items-center justify-between gap-4 p-4">
              <dt class="text-ink-600">موبايل</dt>
              <dd><a [href]="'tel:' + mobile()" class="font-semibold text-brand-800"><bdi class="numeric">{{ mobileLabel() }}</bdi></a></dd>
            </div>
          }
          @if (landline()) {
            <div class="flex items-center justify-between gap-4 p-4">
              <dt class="text-ink-600">أرضي</dt>
              <dd><a [href]="'tel:' + landline()" class="font-semibold text-brand-800"><bdi class="numeric">{{ landline() }}</bdi></a></dd>
            </div>
          }
          @if (address()) {
            <div class="flex items-center justify-between gap-4 p-4">
              <dt class="text-ink-600">العنوان</dt>
              <dd class="text-ink-800">{{ address() }}</dd>
            </div>
          }
          <div class="flex items-center justify-between gap-4 p-4">
            <dt class="text-ink-600">مواعيد العمل</dt>
            <dd class="text-ink-800">{{ hours() ?? 'لسه مش منشورة' }}</dd>
          </div>
        </dl>

        <div class="flex flex-wrap gap-3">
          <marseilia-whatsapp-button [phone]="mobile()" message="السلام عليكم." label="واتساب" />
          <a routerLink="/request-property" class="btn-secondary">اطلب عقار</a>
        </div>
      </div>

      <div class="card overflow-hidden">
        @if (lat() && lng()) {
          <iframe
            title="موقع المكتب على الخريطة"
            class="h-80 w-full border-0"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            [src]="mapUrl()"
          ></iframe>
          <p class="p-4 text-xs text-ink-500">
            الموقع تقريبي عند الشارع، وبيتفعّل بعد موافقة المالك على نشر الإحداثيات.
          </p>
        } @else {
          <div class="grid h-80 place-items-center bg-ink-50 text-sm text-ink-500">الخريطة تتفعّل بعد تأكيد العنوان</div>
        }
      </div>
    </section>
  `,
})
export class ContactPage {
  private readonly store = inject(SiteBootstrapStore);
  readonly mobile = this.store.phone;
  readonly landline = this.store.landline;
  readonly address = this.store.address;
  readonly hours = () => this.store.contact()?.hours ?? null;
  readonly lat = () => this.store.contact()?.latitude ?? null;
  readonly lng = () => this.store.contact()?.longitude ?? null;
  readonly mobileLabel = () => formatEgyptianPhone(this.mobile());
  readonly mapUrl = () =>
    `https://www.openstreetmap.org/export/embed.html?bbox=${(this.lng() ?? 0) - 0.01}%2C${(this.lat() ?? 0) - 0.01}%2C${(this.lng() ?? 0) + 0.01}%2C${(this.lat() ?? 0) + 0.01}&layer=mapnik`;
}
