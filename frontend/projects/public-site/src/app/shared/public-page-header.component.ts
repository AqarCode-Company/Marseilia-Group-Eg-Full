import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'marseilia-public-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './public-page-header.component.html',
})
export class PublicPageHeaderComponent {
  readonly eyebrow = input<string | null>(null);
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
}
