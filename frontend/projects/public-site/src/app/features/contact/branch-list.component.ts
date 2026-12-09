import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '@marseilia/content';
import { BranchRow } from '@marseilia/data-access';

/**
 * The group's published offices as cards. Every number is a click-to-call link and nothing is
 * invented: Jeddah publishes coordinates and no street address or telephone, so its card shows a
 * map link and no phone, rather than a plausible number.
 *
 * This list is the group's, not this office's. The office this site belongs to is on the page
 * above it, described by the site's own settings.
 */
@Component({
  selector: 'marseilia-branch-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      @for (branch of branches(); track branch.id) {
        <article class="card space-y-2 p-5">
          <h3 class="font-display text-lg font-bold text-ink-900">{{ name(branch) }}</h3>
          @if (address(branch)) {
            <p class="text-sm text-ink-600">{{ address(branch) }}</p>
          }
          @if (phones(branch).length) {
            <ul class="space-y-1 text-sm">
              @for (number of phones(branch); track number) {
                <li>
                  <a [href]="'tel:' + dial(number)" class="font-semibold text-accent-700 hover:underline">
                    <bdi class="numeric">{{ number }}</bdi>
                  </a>
                </li>
              }
            </ul>
          }
          @if (branch.fax) {
            <p class="text-xs text-ink-500">{{ i18n.t('فاكس') }} <bdi class="numeric">{{ branch.fax }}</bdi></p>
          }
          @if (mapUrl(branch)) {
            <a [href]="mapUrl(branch)" target="_blank" rel="noopener" class="inline-block text-xs text-accent-700 hover:underline">
              {{ i18n.t('الموقع على الخريطة') }}
            </a>
          }
        </article>
      }
    </div>
  `,
})
export class BranchListComponent {
  readonly i18n = inject(I18nService);
  readonly branches = input.required<readonly BranchRow[]>();

  readonly count = computed(() => this.branches().length);

  name(branch: BranchRow): string {
    return this.i18n.isArabic() ? branch.nameAr : (branch.nameEn ?? branch.nameAr);
  }

  address(branch: BranchRow): string | null {
    return this.i18n.isArabic() ? branch.addressAr : (branch.addressEn ?? branch.addressAr);
  }

  /** Published numbers only, in the order the group prints them. */
  phones(branch: BranchRow): string[] {
    return [branch.phone, branch.phoneAlt, branch.phoneAlt2, branch.mobile].filter(
      (value): value is string => !!value,
    );
  }

  /** tel: takes the digits, not the spaces the group prints between them. */
  dial(number: string): string {
    return number.replace(/[^\d+]/g, '');
  }

  mapUrl(branch: BranchRow): string | null {
    if (branch.latitude === null || branch.longitude === null) return null;
    return `https://www.openstreetmap.org/?mlat=${branch.latitude}&mlon=${branch.longitude}#map=16/${branch.latitude}/${branch.longitude}`;
  }
}
