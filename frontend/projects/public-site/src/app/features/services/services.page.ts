import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';

const SERVICE_KEYS = ['services.sale', 'services.buy', 'services.rent'] as const;

const SERVICE_DEFAULTS: readonly { key: string; title: string; body: string }[] = [
  {
    key: 'services.sale',
    title: 'بيع عقار',
    body: 'تسعير مبني على صفقات فعلية في نفس الشارع، وصور ومعاينة منظمة، ومتابعة لحد العقد.',
  },
  {
    key: 'services.buy',
    title: 'شراء عقار',
    body: 'قائمة قصيرة تناسب ميزانيتك فعلاً، وفحص ورقي للعقار قبل أي جدية.',
  },
  {
    key: 'services.rent',
    title: 'تأجير',
    body: 'إيجار سكني وتجاري، بعقد موثق ومتابعة تحصيل لو العميل طلب.',
  },
];

@Component({
  selector: 'marseilia-services',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PublicPageHeaderComponent],
  templateUrl: './services.page.html',
})
export class ServicesPage {
  readonly i18n = inject(I18nService);

  private readonly store = inject(SiteBootstrapStore);
  readonly linkedProject = this.store.linkedProject;
  readonly intro = () =>
    this.store.block('services.intro') ??
    this.i18n.t('<p>بنشتغل على تلات حاجات، وكل واحدة ليها خطوات واضحة ومسؤول واحد.</p>');

  readonly cards = computed<{ key: string; html: string }[]>(() => {
    const fromDashboard: { key: string; html: string }[] = [];
    for (const key of SERVICE_KEYS) {
      const html = this.store.block(key);
      if (html) fromDashboard.push({ key, html });
    }
    if (fromDashboard.length) return fromDashboard;
    return SERVICE_DEFAULTS.map((service) => ({
      key: service.key,
      html: `<h2>${this.i18n.t(service.title)}</h2><p>${this.i18n.t(service.body)}</p>`,
    }));
  });
}
