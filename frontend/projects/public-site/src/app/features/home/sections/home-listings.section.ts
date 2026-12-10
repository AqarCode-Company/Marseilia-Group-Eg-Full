import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';
import { PagedResult, PropertySummary } from '@marseilia/models';
import { PropertyCardComponent, SkeletonComponent } from '@marseilia/ui';

@Component({
  selector: 'marseilia-home-listings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PropertyCardComponent, SkeletonComponent],
  templateUrl: './home-listings.section.html',
})
export class HomeListingsSection {
  readonly i18n = inject(I18nService);
  readonly listings = input<PagedResult<PropertySummary> | undefined>(undefined);
  readonly phone = input<string | null>(null);
  readonly phoneLabel = input<string | null>(null);
}
