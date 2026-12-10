import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { PropertiesApiService } from '@marseilia/data-access';
import { I18nService, SiteBootstrapStore } from '@marseilia/content';
import { EMPTY_FILTERS, PropertySummary } from '@marseilia/models';
import { formatEgyptianPhone } from '@marseilia/util';
import { SeoService } from '../../shared/seo.service';
import { figureInPhrase } from './home.data';
import { HomeAchievementsSection } from './sections/home-achievements.section';
import { HomeBranchInfoSection } from './sections/home-branch-info.section';
import { HomeContactSection } from './sections/home-contact.section';
import { HomeHeroSection } from './sections/home-hero.section';
import { HomeInnovationSection } from './sections/home-innovation.section';
import { HomeListingsSection } from './sections/home-listings.section';
import { HomeNewsSection } from './sections/home-news.section';
import { HomeProjectsSection } from './sections/home-projects.section';
import { HomeStatsSection } from './sections/home-stats.section';

export { figureInPhrase } from './home.data';

@Component({
  selector: 'marseilia-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HomeHeroSection,
    HomeInnovationSection,
    HomeStatsSection,
    HomeProjectsSection,
    HomeAchievementsSection,
    HomeNewsSection,
    HomeBranchInfoSection,
    HomeListingsSection,
    HomeContactSection,
  ],
  templateUrl: './home.page.html',
})
export class HomePage {
  private readonly api = inject(PropertiesApiService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly i18n = inject(I18nService);
  private readonly seo = inject(SeoService);

  readonly whyTitle = computed(() => this.store.blockTitle('home.why'));
  readonly whyBody = computed(() => this.store.block('home.why'));

  readonly groupStats = computed(() => [
    { value: 7, suffix: '', label: this.i18n.t('فروع') },
    { value: figureInPhrase(this.store.groupProjectsCount()) || 25, suffix: '+', label: this.i18n.t('مشروع') },
    { value: figureInPhrase(this.store.groupExperience()) || 24, suffix: '+', label: this.i18n.t('سنة خبرة') },
    { value: 25, suffix: 'B', label: this.i18n.t('إجمالي الاستثمارات') },
    { value: 4, suffix: 'Msqm', label: this.i18n.t('محفظة الأراضي') },
    { value: figureInPhrase(this.store.groupFamilies()) || 20, suffix: 'K', label: this.i18n.t('عائلة') },
  ]);

  readonly phone = this.store.phone;
  readonly whatsapp = () => this.store.contact()?.whatsApp ?? null;
  readonly hotline = this.store.hotline;
  readonly landline = this.store.landline;
  readonly hours = this.store.hours;
  readonly plusCode = () => this.store.contact()?.plusCode ?? null;
  readonly addressFull = this.store.addressFull;
  readonly linkedProject = this.store.linkedProject;
  readonly groupWebsite = this.store.groupWebsite;
  readonly phoneLabel = () => formatEgyptianPhone(this.phone());

  readonly heroVideo = signal('/video/hero-1600.mp4');
  readonly heroVideoMobile = signal('/video/hero-720.mp4');
  readonly filmPoster = signal('/img/projects/beach5-03-1402.webp');
  readonly contactVideo = signal<string | null>('/video/contact-us.mp4');
  readonly contactPoster = signal('/img/contact-poster.webp');
  readonly reduceMotion = signal(false);

  readonly listings = toSignal(
    this.api.search({ ...EMPTY_FILTERS, pageSize: 6 }).pipe(
      catchError(() => of({ items: [] as PropertySummary[], page: 1, pageSize: 6, totalCount: 0, totalPages: 0 })),
    ),
    { initialValue: undefined },
  );

  constructor() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reduceMotion.set(query.matches);
      query.addEventListener?.('change', (event) => this.reduceMotion.set(event.matches));
    }
    this.seo.set({
      title: this.i18n.t('عقارات للبيع والإيجار'),
      description: this.i18n.t('شقق وفيلات ومحلات للبيع والإيجار مع كود مرجعي لكل عقار.'),
      canonicalPath: '/',
    });
  }
}
