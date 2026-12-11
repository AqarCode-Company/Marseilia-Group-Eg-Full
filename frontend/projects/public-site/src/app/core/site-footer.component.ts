import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService, SiteBootstrapStore, ThemeService } from '@marseilia/content';
import { formatEgyptianPhone } from '@marseilia/util';
import { BrandMarkComponent } from './brand-mark.component';
import { NewsletterBannerComponent } from './newsletter-banner.component';

@Component({
  selector: 'marseilia-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BrandMarkComponent, NewsletterBannerComponent],
  templateUrl: './site-footer.component.html',
})
export class SiteFooterComponent {
  private readonly store = inject(SiteBootstrapStore);
  private readonly theme = inject(ThemeService);
  readonly isDark = this.theme.isDark;
  readonly i18n = inject(I18nService);
  readonly year = new Date().getFullYear();
  readonly siteName = this.store.siteName;
  readonly hotline = this.store.hotline;
  readonly email = this.store.email;
  readonly landline = this.store.landline;
  readonly addressFull = this.store.addressFull;
  readonly hours = this.store.hours;
  readonly relation = this.store.relation;
  readonly services = this.store.services;
  readonly groupWebsite = this.store.groupWebsite;
  readonly groupWebsiteLabel = this.store.groupWebsiteLabel;
  readonly format = (value: string) => formatEgyptianPhone(value);

  readonly mobiles = () => {
    const contact = this.store.contact();
    if (!contact) return [] as string[];
    return [contact.phoneMobile, contact.phoneMobileAlt, contact.phoneMobileAlt2].filter(
      (value): value is string => !!value,
    );
  };
}
