import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService, VERIFICATION_LABELS, verificationHint } from '@marseilia/content';
import { VerificationStatus } from '@marseilia/models';

/**
 * A small, honest label. It exists because the company identity is Probable: the site
 * says so quietly instead of presenting a guess as fact.
 */
@Component({
  selector: 'marseilia-verification-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hint()) {
      <span
        class="badge bg-warning-50 text-warning-700 ring-1 ring-inset ring-warning-700/20"
        [attr.title]="hint()"
      >
        {{ label() }}
      </span>
    }
  `,
})
export class VerificationBadgeComponent {
  private readonly i18n = inject(I18nService);

  readonly status = input<VerificationStatus | null>(null);
  readonly label = computed(() => {
    const status = this.status();
    return status ? `${this.i18n.t('بيانات')} ${this.i18n.t(VERIFICATION_LABELS[status])}` : '';
  });
  readonly hint = computed(() => this.i18n.t(verificationHint(this.status()) ?? ''));
}
