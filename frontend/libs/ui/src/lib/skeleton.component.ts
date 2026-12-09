import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'marseilia-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="animate-pulse rounded-md bg-ink-100" [style.height]="height()"></div>`,
})
export class SkeletonComponent {
  readonly height = input('1rem');
}
