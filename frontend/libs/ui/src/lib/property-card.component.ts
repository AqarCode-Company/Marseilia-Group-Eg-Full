import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService, LanguageService } from '@marseilia/content';
import { RouterLink } from '@angular/router';
import { PropertySummary } from '@marseilia/models';
import { FormatLanguage, formatArea, formatBedrooms, formatPriceShort } from '@marseilia/util';

/**
 * The one listing card in the product. Price-on-request is a first-class state, not an
 * empty string: a card with a blank price reads as broken, and a card with a fake price
 * is worse.
 */
@Component({
  selector: 'marseilia-property-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <article class="card card-hover group flex h-full flex-col overflow-hidden">
      <a
        [routerLink]="['/property', property().slug]"
        class="relative block aspect-[4/3] overflow-hidden bg-ink-100"
        [attr.aria-label]="property().titleAr"
      >
        @if (property().primaryImageUrl) {
          <img
            [src]="property().primaryImageUrl"
            [alt]="property().titleAr"
            width="800"
            height="600"
            loading="lazy"
            class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        } @else {
          <!-- No photograph of this listing yet: the group's own project photography stands in,
               with the card still stating the type and the reference code, and a label that says
               the picture is illustrative rather than the property itself. -->
          <img
            src="/img/projects/hayat01-800.webp"
            [alt]="''"
            width="800"
            height="566"
            loading="lazy"
            class="h-full w-full object-cover"
            aria-hidden="true"
          />
          <div class="absolute inset-0 bg-brand-solid-active/55"></div>
          <span class="absolute inset-3 rounded-xs border border-accent-500/40" aria-hidden="true"></span>
          <div class="absolute inset-x-0 bottom-0 p-4">
            <p class="font-display text-2xl font-bold text-white">{{ typeLabel() }}</p>
            <p class="text-xs text-white/75">{{ i18n.t('كود') }} <bdi class="numeric">{{ property().referenceCode }}</bdi></p>
          </div>
          <p class="absolute end-4 top-4 rounded-pill bg-brand-solid-active/70 px-2 py-0.5 text-[0.6875rem] text-white/85">{{ i18n.t('صورة توضيحية') }}</p>
        }
        <span class="badge absolute end-3 top-3 bg-white/95 text-ink-800 shadow-xs">
          {{ listingLabel() }}
        </span>
      </a>

      <div class="flex flex-1 flex-col gap-3 p-4">
        <h3 class="text-lg font-semibold leading-snug text-ink-900">
          <a [routerLink]="['/property', property().slug]" class="hover:text-brand-800">{{ property().titleAr }}</a>
        </h3>

        <p class="text-sm text-ink-600">
          @if (property().locationNameAr) { {{ property().locationNameAr }} · } {{ typeLabel() }}
        </p>

        <ul class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-700">
          <li><bdi class="numeric">{{ areaLabel() }}</bdi></li>
          <li>{{ bedroomLabel() }}</li>
          @if (property().bathrooms) {
            <li>{{ property().bathrooms }} {{ i18n.t('حمام') }}</li>
          }
        </ul>

        <div class="mt-auto flex items-end justify-between gap-2 border-t border-ink-100 pt-3">
          <p class="font-display text-lg font-bold text-ink-900">
            <bdi class="numeric">{{ priceLabel() }}</bdi>
          </p>
          <span class="text-xs text-ink-500">
            {{ i18n.t('كود') }} <bdi class="numeric">{{ property().referenceCode }}</bdi>
          </span>
        </div>
      </div>
    </article>
  `,
})
export class PropertyCardComponent {
  readonly i18n = inject(I18nService);
  private readonly language = inject(LanguageService);

  readonly property = input.required<PropertySummary>();

  readonly listingLabel = computed(() => (this.property().listingType === 'rent' ? this.i18n.t('للإيجار') : this.i18n.t('للبيع')));
  readonly priceLabel = computed(() =>
    formatPriceShort(this.property().priceOnRequest ? null : this.property().price, this.t, this.lang()),
  );
  readonly areaLabel = computed(() => formatArea(this.property().areaSqm, this.t, this.lang()));
  readonly bedroomLabel = computed(() => formatBedrooms(this.property().bedrooms, this.t, this.lang()));
  readonly typeLabel = computed(() => this.i18n.t(PROPERTY_TYPE_LABELS[this.property().propertyType] ?? ''));
  readonly t = (source: string) => this.i18n.t(source);
  readonly lang = computed<FormatLanguage>(() => (this.language.isArabic() ? 'ar' : 'en'));
}

export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  apartment: 'شقة',
  villa: 'فيلا',
  townhouse: 'تاون هاوس',
  duplex: 'دوبلكس',
  building: 'عمارة',
  commercial: 'تجاري',
  office: 'مكتب إداري',
  shop: 'محل',
  land: 'أرض',
  chalet: 'شاليه',
  other: 'أخرى',
};
