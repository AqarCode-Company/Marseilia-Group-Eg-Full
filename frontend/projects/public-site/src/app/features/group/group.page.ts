import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@marseilia/ui';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { GROUP_PROJECT_SHOTS } from '../../shared/group-projects';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, PublicPageHeaderComponent],
  templateUrl: './group.page.html',
})
export class GroupPage {
  readonly i18n = inject(I18nService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly seo = inject(SeoService);

  readonly groupName = computed(() => this.store.identity()?.groupNameAr ?? null);
  readonly projectShots = () => GROUP_PROJECT_SHOTS;
  readonly tagline = computed(() => this.store.identity()?.groupTaglineAr ?? null);
  readonly slogan = computed(() => this.store.identity()?.groupSloganAltAr ?? null);
  readonly relation = this.store.relation;
  readonly groupWebsite = this.store.groupWebsite;

  readonly groupWebsiteLabel = this.store.groupWebsiteLabel;

  readonly sections = computed(() => {
    const wanted = ['group.companies', 'group.projects', 'group.branches'];
    return wanted
      .map((key) => this.store.content().find((b) => b.key === key))
      .filter((b): b is { key: string; title: string | null; bodyHtml: string | null } => !!b && !!b.bodyHtml);
  });

  constructor() {
    this.seo.set({
      title: this.i18n.t('مرسيليا جروب'),
      description: this.i18n.t('مشروعات وشركات وفروع مرسيليا جروب كما هي منشورة على موقعها الرسمي.'),
      canonicalPath: '/group',
    });
  }
}
