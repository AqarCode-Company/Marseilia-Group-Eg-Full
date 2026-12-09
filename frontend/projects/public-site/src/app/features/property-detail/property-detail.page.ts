import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService, LanguageService } from '@marseilia/content';
import { PropertyDetail } from '@marseilia/models';
import { PROPERTY_TYPE_LABELS, WhatsAppButtonComponent } from '@marseilia/ui';
import { FormatLanguage, formatArea, formatBedrooms, formatFloor, formatPrice, formatRentPeriod } from '@marseilia/util';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-property-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, WhatsAppButtonComponent],
  template: `
    @if (property(); as p) {
      <article class="container-page py-8">
        <nav class="mb-4 text-sm text-ink-600" [attr.aria-label]="i18n.t('مسار التنقل')">
          <a routerLink="/" class="hover:underline">{{ i18n.t('الرئيسية') }}</a>
          <span aria-hidden="true"> / </span>
          <a routerLink="/properties" class="hover:underline">{{ i18n.t('العقارات') }}</a>
          <span aria-hidden="true"> / </span>
          <span class="text-ink-800">{{ p.titleAr }}</span>
        </nav>

        <div class="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div class="space-y-6">
            <div class="card overflow-hidden">
              @if (p.media.length) {
                <img
                  [src]="p.media[0].url"
                  [alt]="p.media[0].alt ?? p.titleAr"
                  width="1600"
                  height="1200"
                  class="aspect-[4/3] w-full object-cover"
                />
              } @else {
                <div class="grid aspect-[4/3] place-items-center bg-ink-100 text-sm text-ink-500">{{ i18n.t('لا توجد صور بعد') }}</div>
              }
            </div>

            @if (p.media.length > 1) {
              <ul class="grid grid-cols-3 gap-3">
                @for (media of p.media.slice(1, 4); track media.url) {
                  <li class="card overflow-hidden">
                    <img [src]="media.url" [alt]="media.alt ?? p.titleAr" class="aspect-[4/3] w-full object-cover" />
                  </li>
                }
              </ul>
            }

            <section class="card space-y-4 p-6">
              <h1 class="font-display text-2xl font-bold text-ink-900">{{ p.titleAr }}</h1>
              <p class="text-sm text-ink-600">{{ p.location?.nameAr }} · {{ typeLabel() }}</p>

              <dl class="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                <div>
                  <dt class="text-ink-500">{{ i18n.t('المساحة') }}</dt>
                  <dd class="font-semibold text-ink-900"><bdi class="numeric">{{ areaLabel() }}</bdi></dd>
                </div>
                <div>
                  <dt class="text-ink-500">{{ i18n.t('الغرف') }}</dt>
                  <dd class="font-semibold text-ink-900">{{ bedroomLabel() }}</dd>
                </div>
                <div>
                  <dt class="text-ink-500">{{ i18n.t('الحمامات') }}</dt>
                  <dd class="font-semibold text-ink-900">{{ p.bathrooms ?? '-' }}</dd>
                </div>
                <div>
                  <dt class="text-ink-500">{{ i18n.t('الدور') }}</dt>
                  <dd class="font-semibold text-ink-900">{{ floorLabel() || '-' }}</dd>
                </div>
              </dl>

              @if (p.descriptionAr) {
                <p class="whitespace-pre-line leading-relaxed text-ink-800">{{ p.descriptionAr }}</p>
              }

              @if (p.amenities.length) {
                <ul class="flex flex-wrap gap-2">
                  @for (amenity of p.amenities; track amenity) {
                    <li class="chip">{{ amenity }}</li>
                  }
                </ul>
              }
            </section>
          </div>

          <aside class="space-y-4 lg:sticky lg:top-24 lg:h-fit">
            <div class="card space-y-3 p-6">
              <p class="text-sm text-ink-500">{{ i18n.t('السعر') }}</p>
              <p class="font-display text-2xl font-bold text-ink-900">
                <bdi class="numeric">{{ priceLabel() }}</bdi>
                @if (p.rentPeriod) {
                  <span class="text-sm font-medium text-ink-600">{{ rentLabel() }}</span>
                }
              </p>
              <p class="text-xs text-ink-500">
                {{ i18n.t('الكود المرجعي') }}: <bdi class="numeric">{{ p.referenceCode }}</bdi>
              </p>
              <marseilia-whatsapp-button
                [phone]="whatsapp()"
                [message]="whatsappMessage()"
                [label]="i18n.t('اسأل عن العقار واتساب')"
              />
              <a [routerLink]="['/request-property']" [queryParams]="{ ref: p.referenceCode }" class="btn-secondary w-full">
                {{ i18n.t('ابعت طلب معاينة') }}
              </a>
            </div>

            <div class="card space-y-2 p-5 text-sm text-ink-600">
              <p class="font-semibold text-ink-900">{{ i18n.t('قبل ما تعاين') }}</p>
              <p>{{ i18n.t('الموقع على الخريطة يحدد الشارع فقط، مش رقم العمارة، حفاظاً على خصوصية المالك.') }}</p>
              <p>{{ i18n.t('الكود المرجعي هو اللي بيتم عليه أي كلام بينا وبينك.') }}</p>
            </div>
          </aside>
        </div>
      </article>
    }
  `,
})
export class PropertyDetailPage {
  readonly i18n = inject(I18nService);
  private readonly language = inject(LanguageService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly seo = inject(SeoService);

  /** Resolved by propertyResolver before the component renders. */
  readonly property = input<PropertyDetail | null>(null);

  readonly priceLabel = computed(() => {
    const p = this.property();
    if (!p) return '';
    return formatPrice(p.price, p.currency, p.priceOnRequest || !this.store.showPrices(), this.t, this.lang());
  });
  readonly areaLabel = computed(() => formatArea(this.property()?.areaSqm, this.t, this.lang()));
  readonly bedroomLabel = computed(() => formatBedrooms(this.property()?.bedrooms, this.t, this.lang()));
  readonly floorLabel = computed(() => formatFloor(this.property()?.floor, this.t, this.lang()));
  readonly rentLabel = computed(() => formatRentPeriod(this.property()?.rentPeriod, this.t));
  readonly typeLabel = computed(() => {
    const type = this.property()?.propertyType;
    // An unmapped type renders as it comes from the API rather than as a blank.
    return type ? this.i18n.t(PROPERTY_TYPE_LABELS[type] ?? type) : '';
  });
  readonly t = (source: string) => this.i18n.t(source);
  readonly lang = computed<FormatLanguage>(() => (this.language.isArabic() ? 'ar' : 'en'));
  readonly whatsapp = computed(() => this.store.contact()?.whatsApp ?? this.store.phone());
  readonly whatsappMessage = computed(() => {
    const p = this.property();
    return p ? `السلام عليكم، مهتم بالعقار كود ${p.referenceCode} (${p.titleAr}).` : 'السلام عليكم.';
  });

  constructor() {
    const p = this.property();
    if (p) {
      this.seo.set({
        title: `${p.titleAr} - كود ${p.referenceCode}`,
        description: p.descriptionAr?.slice(0, 155) ?? `${p.titleAr}${p.location?.nameAr ? ' في ' + p.location.nameAr : ''}.`,
        image: p.media[0]?.url,
        canonicalPath: `/property/${p.slug}`,
        noIndex: p.status === 'withdrawn',
      });
      this.seo.setJsonLd('ld-property', {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.titleAr,
        sku: p.referenceCode,
        description: p.descriptionAr ?? undefined,
        image: p.media.map((m) => m.url),
        offers: p.price && !p.priceOnRequest
          ? { '@type': 'Offer', price: p.price, priceCurrency: p.currency, availability: 'https://schema.org/InStock' }
          : undefined,
      });
    }
  }
}
