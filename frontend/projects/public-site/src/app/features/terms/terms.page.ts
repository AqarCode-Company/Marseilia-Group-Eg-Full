import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '@marseilia/content';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';

@Component({
  selector: 'marseilia-terms',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PublicPageHeaderComponent],
  templateUrl: './terms.page.html',
})
export class TermsPage {
  readonly i18n = inject(I18nService);
}
