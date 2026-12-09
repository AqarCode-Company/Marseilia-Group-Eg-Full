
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
      <div class="space-y-5">
        <div>
          <h1 class="font-display text-3xl font-bold text-ink-900">تواصل معنا</h1>
          <div class="mt-2 max-w-prose text-ink-600 [&_p]:m-0" [innerHTML]="note()"></div>
        </div>

        <dl class="card divide-y divide-ink-200 text-sm">
          @if (hotline()) {
            <div class="flex items-center justify-between gap-4 p-4">
              <dt class="text-ink-600">الخط الساخن</dt>
              <dd>
                <a [href]="'tel:' + hotline()" class="font-display text-lg font-bold text-ink-900">
                  <bdi class="numeric">{{ hotline() }}</bdi>
                </a>
              </dd>
            </div>
          }
          @for (number of mobiles(); track number) {
            <div class="flex items-center justify-between gap-4 p-4">
              <dt class="text-ink-600">موبايل</dt>
              <dd>
                <a [href]="'tel:' + number" class="font-semibold text-accent-700">
                  <bdi class="numeric">{{ format(number) }}</bdi>
                </a>
              </dd>
            </div>
          }
          @if (landline()) {
            <div class="flex items-center justify-between gap-4 p-4">
              <dt class="text-ink-600">أرضي</dt>
              <dd><a [href]="'tel:' + landline()" class="font-semibold text-accent-700"><bdi class="numeric">{{ landline() }}</bdi></a></dd>
            </div>
          }
          @if (landlineAlt()) {
            <div class="flex items-center justify-between gap-4 p-4">
              <dt class="text-ink-600">أرضي ثانٍ</dt>
              <dd><a [href]="'tel:' + landlineAlt()!" class="font-semibold text-accent-700"><bdi class="numeric">{{ landlineAlt() }}</bdi></a></dd>
            </div>
          }
          @if (email()) {
            <div class="flex items-center justify-between gap-4 p-4">
              <dt class="text-ink-600">الإيميل</dt>
              <dd><a [href]="'mailto:' + email()" class="font-semibold text-accent-700"><bdi>{{ email() }}</bdi></a></dd>
            </div>
          }
          @if (addressFull()) {
            <div class="flex items-start justify-between gap-4 p-4">
              <dt class="text-ink-600">العنوان</dt>
              <dd class="max-w-xs text-end text-ink-800">{{ addressFull() }}</dd>
            </div>
          }
          @if (hours()) {
            <div class="flex items-center justify-between gap-4 p-4">
              <dt class="text-ink-600">مواعيد العمل</dt>
              <dd class="text-ink-800">{{ hours() }}</dd>
            </div>
          }
        </dl>

        <div class="flex flex-wrap gap-3">
          <marseilia-whatsapp-button [phone]="whatsapp()" message="السلام عليكم." label="واتساب" />
          <a routerLink="/request-property" class="btn-secondary">اطلب عقار</a>
        </div>
      </div>

      <div class="space-y-4">
        <div class="card overflow-hidden">
          <div class="brand-pattern relative flex h-72 flex-col justify-end p-6">
            <div class="relative space-y-1.5">
              <p class="eyebrow text-accent-300">الموقع</p>
              @if (addressFull()) {
                <p class="max-w-sm font-display text-lg font-bold leading-relaxed text-white">{{ addressFull() }}</p>
              }
              @if (plusCode()) {
                <p class="text-xs text-ink-200">
                  <span>بلك كود <bdi class="numeric">{{ plusCode() }}</bdi></span>
                  <span class="mx-1 opacity-50">·</span>
                  <bdi class="numeric">{{ lat() }}</bdi>, <bdi class="numeric">{{ lng() }}</bdi>
                </p>
              }
            </div>
          </div>
          <div class="flex flex-wrap gap-2 border-t border-ink-200 bg-white p-4">
            <a [href]="mapsUrl()" target="_blank" rel="noopener" class="btn-primary">افتح في خرائط جوجل</a>
            <a [href]="osmUrl()" target="_blank" rel="noopener" class="btn-secondary">خريطة مفتوحة</a>
          </div>
        </div>

        <div class="card space-y-2 p-5 text-sm text-ink-700">
          <p class="font-semibold text-ink-900">إزاي توصل</p>
          <p>المكتب في الدور الأول فوق البنك العربي الأفريقي الدولي، على شارع شكري القواتلي. لو جاي بالعربية، نزّل عند البنك واطلع الدور الأول.</p>
          @if (groupWebsite()) {
            <p class="text-xs text-ink-500">
              مرسيليا فرع المحلة الكبرى ·
              <a [href]="groupWebsite()" target="_blank" rel="noopener" class="text-accent-700 hover:underline">موقع المجموعة</a>
            </p>
          }
        </div>
      </div>
    </section>
  `,
})
export class ContactPage {
  private readonly store = inject(SiteBootstrapStore);
  readonly hotline = this.store.hotline;
  readonly email = this.store.email;
  readonly landline = this.store.landline;
  readonly landlineAlt = () => this.store.contact()?.phoneLandlineAlt ?? null;
  readonly addressFull = this.store.addressFull;
  readonly hours = this.store.hours;
  readonly plusCode = () => this.store.contact()?.plusCode ?? null;
  readonly whatsapp = () => this.store.contact()?.whatsApp ?? null;
  readonly groupWebsite = this.store.groupWebsite;
  readonly lat = () => this.store.contact()?.latitude ?? null;
  readonly lng = () => this.store.contact()?.longitude ?? null;
  readonly format = (value: string) => formatEgyptianPhone(value);
  readonly note = () =>
    this.store.block('contact.note') ?? '<p>المكالمة أسرع من الفورم لو مستعجل. المكتب مفتوح من الأحد للخميس.</p>';

  readonly mobiles = () => {
    const contact = this.store.contact();
    if (!contact) return [] as string[];
    return [contact.phoneMobile, contact.phoneMobileAlt, contact.phoneMobileAlt2].filter(
      (value): value is string => !!value,
    );
  };

  readonly mapsUrl = () => `https://www.google.com/maps/search/?api=1&query=${this.lat()},${this.lng()}`;
  readonly osmUrl = () => `https://www.openstreetmap.org/?mlat=${this.lat()}&mlon=${this.lng()}#map=17/${this.lat()}/${this.lng()}`;
}
