import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { BranchRow, BranchesApiService } from '@marseilia/data-access';
import { WhatsAppButtonComponent } from '@marseilia/ui';
import { formatEgyptianPhone } from '@marseilia/util';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { BranchListComponent } from './branch-list.component';

@Component({
  selector: 'marseilia-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, WhatsAppButtonComponent, BranchListComponent, PublicPageHeaderComponent],
  templateUrl: './contact.page.html',
})
export class ContactPage {
  readonly i18n = inject(I18nService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly branchesApi = inject(BranchesApiService);

  readonly siteName = this.store.siteName;
  readonly hotline = this.store.hotline;
  readonly email = this.store.email;
  readonly landline = this.store.landline;
  readonly landlineAlt = () => this.store.contact()?.phoneLandlineAlt ?? null;
  readonly addressFull = this.store.addressFull;
  readonly hours = this.store.hours;
  readonly plusCode = () => this.store.contact()?.plusCode ?? null;
  readonly whatsapp = () => this.store.contact()?.whatsApp ?? null;
  readonly groupWebsite = this.store.groupWebsite;
  readonly lat = () => this.store.contact()?.latitude ?? null;
  readonly lng = () => this.store.contact()?.longitude ?? null;
  readonly format = (value: string) => formatEgyptianPhone(value);
  readonly note = () =>
    this.store.block('contact.note') ?? this.i18n.t('<p>المكالمة أسرع من الفورم لو مستعجل. المكتب مفتوح من الأحد للخميس.</p>');

  readonly mobiles = () => {
    const contact = this.store.contact();
    if (!contact) return [] as string[];
    return [contact.phoneMobile, contact.phoneMobileAlt, contact.phoneMobileAlt2].filter(
      (value): value is string => !!value,
    );
  };

  readonly branches = signal<readonly BranchRow[]>([]);
  readonly relation = () => this.store.relation();
  readonly mapsUrl = () => `https://www.google.com/maps/search/?api=1&query=${this.lat()},${this.lng()}`;
  readonly osmUrl = () => `https://www.openstreetmap.org/?mlat=${this.lat()}&mlon=${this.lng()}#map=17/${this.lat()}/${this.lng()}`;

  constructor() {
    this.branchesApi.list().subscribe({
      next: (rows) => this.branches.set(rows),
      error: () => this.branches.set([]),
    });
  }
}
