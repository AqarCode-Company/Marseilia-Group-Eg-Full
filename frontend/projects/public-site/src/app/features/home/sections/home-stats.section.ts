import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CountUpDirective, RevealDirective } from '@marseilia/ui';
import { GroupStat } from '../home.data';

@Component({
  selector: 'marseilia-home-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RevealDirective, CountUpDirective],
  templateUrl: './home-stats.section.html',
})
export class HomeStatsSection {
  readonly stats = input.required<GroupStat[]>();
}
