import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '@marseilia/content';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';

@Component({
  selector: 'marseilia-privacy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PublicPageHeaderComponent],
  templateUrl: './privacy.page.html',
})
export class PrivacyPage {
  readonly i18n = inject(I18nService);
}
