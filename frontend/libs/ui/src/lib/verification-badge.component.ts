import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { VERIFICATION_LABELS, verificationHint } from '@marseilia/content';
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
  readonly status = input<VerificationStatus | null>(null);
  readonly label = computed(() => {
    const status = this.status();
    return status ? `بيانات ${VERIFICATION_LABELS[status]}` : '';
  });
  readonly hint = computed(() => verificationHint(this.status()));
}
