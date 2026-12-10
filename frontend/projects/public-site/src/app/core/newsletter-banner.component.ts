import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18nService } from '@marseilia/content';

@Component({
  selector: 'marseilia-newsletter-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './newsletter-banner.component.html',
})
export class NewsletterBannerComponent {
  readonly i18n = inject(I18nService);
  readonly email = signal('');
  readonly subscribed = signal(false);

  subscribe(event: Event): void {
    event.preventDefault();
    if (!this.email().trim()) return;
    this.subscribed.set(true);
    this.email.set('');
  }
}
