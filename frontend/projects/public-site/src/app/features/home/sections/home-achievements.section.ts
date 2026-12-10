import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';
import { ACHIEVEMENT_CARDS, scrollCarouselTrack } from '../home.data';

@Component({
  selector: 'marseilia-home-achievements',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './home-achievements.section.html',
})
export class HomeAchievementsSection {
  readonly i18n = inject(I18nService);
  readonly achievementCards = ACHIEVEMENT_CARDS;

  scroll(track: HTMLElement, direction: 1 | -1): void {
    scrollCarouselTrack(track, direction);
  }
}
