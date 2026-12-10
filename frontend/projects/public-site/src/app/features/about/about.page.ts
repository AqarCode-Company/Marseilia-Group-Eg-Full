import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { RevealDirective, VerificationBadgeComponent } from '@marseilia/ui';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';

@Component({
  selector: 'marseilia-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VerificationBadgeComponent, RevealDirective, PublicPageHeaderComponent],
  templateUrl: './about.page.html',
})
export class AboutPage {
  readonly i18n = inject(I18nService);

  private readonly store = inject(SiteBootstrapStore);
  readonly status = () => this.store.identity()?.verificationStatus ?? 'Probable';
  readonly siteName = this.store.siteName;
  readonly branchName = this.store.branchName;
  readonly relation = this.store.relation;
  readonly services = this.store.services;
  readonly category = () => this.store.identity()?.categoryAr ?? null;
  readonly linkedProject = this.store.linkedProject;
  readonly groupWebsite = this.store.groupWebsite;
  readonly groupWebsiteLabel = this.store.groupWebsiteLabel;
  readonly whyTitle = computed(() => this.store.blockTitle('home.why'));
  readonly whyBody = computed(() => this.store.block('home.why'));
  readonly aboutImage = () => this.store.media()?.aboutImageUrl ?? null;
  readonly title = () => this.store.blockTitle('about.intro') ?? this.i18n.t('عن مرسيليا');
  readonly intro = () =>
    this.store.block('about.intro') ??
    this.i18n.t('<p>مرسيليا من مرسيليا جروب. بنشتغل في بيع وتأجير الشقق والفيلات والمحلات.</p>');
}
