import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';

/**
 * One content block per service card, so each card carries its own source and verification
 * status in the dashboard instead of sharing one paragraph of hardcoded copy.
 */
const SERVICE_KEYS = ['services.sale', 'services.buy', 'services.rent', 'services.manage'] as const;

/** Wording used until the four blocks are seeded; it is what the page shipped with. */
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
  {
    key: 'services.manage',
    title: 'إدارة أملاك',
    body: 'متابعة إيجارات وصيانة وتقارير شهرية للمالك، بمصاريف موافَق عليها مقدماً.',
  },
];

@Component({
  selector: 'marseilia-services',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="container-page py-12">
      <h1 class="font-display text-3xl font-bold text-ink-900">{{ i18n.t('خدماتنا') }}</h1>
      <div class="mt-2 max-w-prose text-ink-600 [&_p]:m-0" [innerHTML]="intro()"></div>

      <div class="mt-8 grid gap-5 sm:grid-cols-2">
        @for (service of cards(); track service.key) {
          <article class="card p-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink-900 [&_p]:mt-1 [&_p]:text-sm [&_p]:text-ink-600" [innerHTML]="service.html"></article>
        }
      </div>

      @if (linkedProject()) {
        <div class="card mt-6 flex flex-wrap items-center justify-between gap-3 p-6">
          <div>
            <p class="eyebrow">{{ i18n.t('المشروع المرتبط') }}</p>
            <p class="mt-1 font-display text-lg font-bold text-ink-900">{{ linkedProject() }}</p>
          </div>
          <a routerLink="/contact" class="btn-secondary">{{ i18n.t('اسأل عن المشروع') }}</a>
        </div>
      }

      <div class="mt-10 flex flex-wrap gap-3">
        <a routerLink="/sell-or-rent" class="btn-primary">{{ i18n.t('اعرض عقارك') }}</a>
        <a routerLink="/request-property" class="btn-secondary">{{ i18n.t('اطلب عقار') }}</a>
      </div>
    </section>
  `,
})
export class ServicesPage {
  readonly i18n = inject(I18nService);

  private readonly store = inject(SiteBootstrapStore);
  readonly linkedProject = this.store.linkedProject;
  readonly intro = () =>
    this.store.block('services.intro') ??
    this.i18n.t('<p>بنشتغل على أربع حاجات، وكل واحدة ليها خطوات واضحة ومسؤول واحد.</p>');

  /** The dashboard's blocks when they exist, the shipped wording otherwise. */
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
