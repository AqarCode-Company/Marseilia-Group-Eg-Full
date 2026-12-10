import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';

@Component({
  selector: 'marseilia-home-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './home-hero.section.html',
})
export class HomeHeroSection {
  readonly i18n = inject(I18nService);
  readonly reduceMotion = input.required<boolean>();
  readonly heroVideo = input.required<string>();
  readonly heroVideoMobile = input.required<string>();
  readonly filmPoster = input.required<string>();
}
