import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PropertySummary } from '@marseilia/models';
import { formatArea, formatBedrooms, formatPriceShort } from '@marseilia/util';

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
          <!-- No photograph yet: the branded surface, drawn from the tokens, instead of a grey box. -->
          <div class="brand-pattern relative flex h-full flex-col justify-end p-4">
            <span class="pointer-events-none absolute inset-3 rounded-xs border border-accent-500/40" aria-hidden="true"></span>
            <div class="relative space-y-0.5">
              <p class="font-display text-2xl font-bold text-white">{{ typeLabel() }}</p>
              <p class="text-xs text-white/65">كود <bdi class="numeric">{{ property().referenceCode }}</bdi></p>
            </div>
          </div>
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
            <li>{{ property().bathrooms }} حمام</li>
          }
        </ul>

        <div class="mt-auto flex items-end justify-between gap-2 border-t border-ink-100 pt-3">
          <p class="font-display text-lg font-bold text-ink-900">
            <bdi class="numeric">{{ priceLabel() }}</bdi>
          </p>
          <span class="text-xs text-ink-500">
            كود <bdi class="numeric">{{ property().referenceCode }}</bdi>
          </span>
        </div>
      </div>
    </article>
  `,
})
export class PropertyCardComponent {
  readonly property = input.required<PropertySummary>();

  readonly listingLabel = computed(() => (this.property().listingType === 'rent' ? 'للإيجار' : 'للبيع'));
  readonly priceLabel = computed(() =>
    formatPriceShort(this.property().priceOnRequest ? null : this.property().price),
  );
  readonly areaLabel = computed(() => formatArea(this.property().areaSqm));
  readonly bedroomLabel = computed(() => formatBedrooms(this.property().bedrooms));
  readonly typeLabel = computed(() => PROPERTY_TYPE_LABELS[this.property().propertyType] ?? 'عقار');
}

const PROPERTY_TYPE_LABELS: Record<string, string> = {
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
