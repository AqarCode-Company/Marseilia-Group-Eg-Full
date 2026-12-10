import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';
import { WhatsAppButtonComponent } from '@marseilia/ui';

@Component({
  selector: 'marseilia-home-branch-info',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, WhatsAppButtonComponent],
  templateUrl: './home-branch-info.section.html',
})
export class HomeBranchInfoSection {
  readonly i18n = inject(I18nService);
  readonly addressFull = input<string | null>(null);
  readonly hours = input<string | null>(null);
  readonly plusCode = input<string | null>(null);
  readonly hotline = input<string | null>(null);
  readonly phone = input<string | null>(null);
  readonly phoneLabel = input<string | null>(null);
  readonly landline = input<string | null>(null);
  readonly whatsapp = input<string | null>(null);
  readonly linkedProject = input<string | null>(null);
  readonly groupWebsite = input<string | null>(null);
}
