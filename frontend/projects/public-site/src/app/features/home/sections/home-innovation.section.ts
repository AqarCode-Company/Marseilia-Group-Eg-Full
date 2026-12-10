import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';

@Component({
  selector: 'marseilia-home-innovation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './home-innovation.section.html',
})
export class HomeInnovationSection {
  readonly i18n = inject(I18nService);
  readonly whyTitle = input<string | null>(null);
  readonly whyBody = input<string | null>(null);
}
