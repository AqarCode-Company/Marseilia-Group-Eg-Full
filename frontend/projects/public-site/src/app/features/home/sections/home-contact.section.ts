import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { I18nService } from '@marseilia/content';
import { InquiriesApiService } from '@marseilia/data-access';
import { newRequestId } from '../../../shared/request-id';

@Component({
  selector: 'marseilia-home-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './home-contact.section.html',
})
export class HomeContactSection {
  private readonly inquiriesApi = inject(InquiriesApiService);
  readonly i18n = inject(I18nService);

  readonly hotline = input<string | null>(null);
  readonly contactVideo = input<string | null>(null);
  readonly contactPoster = input.required<string>();
  readonly reduceMotion = input.required<boolean>();

  readonly firstName = signal('');
  readonly lastName = signal('');
  readonly contactPhone = signal('');
  readonly contactEmail = signal('');
  readonly contactSubmitting = signal(false);
  readonly contactSent = signal(false);

  submitQuickContact(event: Event): void {
    event.preventDefault();
    const phone = this.contactPhone().trim();
    const fullName = `${this.firstName().trim()} ${this.lastName().trim()}`.trim();
    if (!phone || !fullName || this.contactSubmitting()) return;
    this.contactSubmitting.set(true);
    this.inquiriesApi
      .submit(
        {
          kind: 'contact_message',
          fullName,
          phone,
          email: this.contactEmail().trim() || null,
          source: 'website_home',
          consent: true,
        },
        newRequestId(),
      )
      .pipe(catchError(() => of(null)))
      .subscribe((res) => {
        this.contactSubmitting.set(false);
        if (res !== null) {
          this.contactSent.set(true);
        }
      });
  }
}
