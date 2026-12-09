import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * One line the screen has to say to the person using it: it worked, or it did not and here is the
 * reason. Every dashboard screen wrote this out itself, ten times as a success line and four as an
 * error with a retry button, which is how one screen ends up with a different colour, a different
 * padding or no retry at all.
 *
 * The tone owns the colour and the text colour that goes with it, the message is the sentence, and
 * an action is projected: a retry button where the screen can retry, nothing where it cannot.
 */
@Component({
  selector: 'marseilia-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card flex flex-wrap items-center justify-between gap-3 border-s-4 p-3" [class]="toneClass()">
      <p class="text-sm" [class]="textClass()">{{ message() }}</p>
      <ng-content />
    </div>
  `,
})
export class NoticeComponent {
  readonly tone = input<'success' | 'danger'>('success');

  readonly message = input.required<string>();

  readonly toneClass = () =>
    this.tone() === 'danger' ? 'border-s-danger-700' : 'border-s-success-600';

  readonly textClass = () => (this.tone() === 'danger' ? 'text-danger-700' : 'text-ink-800');
}
