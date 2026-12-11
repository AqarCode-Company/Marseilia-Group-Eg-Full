import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService, LanguageService } from '@marseilia/content';
import { PropertyDetail } from '@marseilia/models';
import { PROPERTY_TYPE_LABELS, WhatsAppButtonComponent } from '@marseilia/ui';
import { FormatLanguage, formatArea, formatBedrooms, formatFloor, formatPrice, formatRentPeriod } from '@marseilia/util';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-property-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, WhatsAppButtonComponent, PublicPageHeaderComponent],
  templateUrl: './property-detail.page.html',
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
    if (!p) return this.i18n.t('السلام عليكم.');
    return `${this.i18n.t('السلام عليكم، مهتم بالعقار كود')} ${p.referenceCode} (${p.titleAr}).`;
  });

  constructor() {
    const p = this.property();
    if (p) {
      this.seo.set({
        title: `${p.titleAr} - ${this.i18n.t('كود')} ${p.referenceCode}`,
        description: p.descriptionAr?.slice(0, 155) ?? `${p.titleAr}${p.location?.nameAr ? ' - ' + p.location.nameAr : ''}.`,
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
