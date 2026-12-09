import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';

@Component({
  selector: 'marseilia-services',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="container-page py-12">
      <h1 class="font-display text-3xl font-bold text-ink-900">{{ i18n.t('خدماتنا') }}</h1>
      <div class="mt-2 max-w-prose text-ink-600 [&_p]:m-0" [innerHTML]="intro()"></div>

      <div class="mt-8 grid gap-5 sm:grid-cols-2">
        @for (service of services; track service.title) {
          <article class="card space-y-2 p-6">
            <h2 class="text-lg font-semibold text-ink-900">{{ service.title }}</h2>
            <p class="text-sm text-ink-600">{{ service.body }}</p>
          </article>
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

  readonly services = [
    { title: this.i18n.t('بيع عقار'), body: this.i18n.t('تسعير مبني على صفقات فعلية في نفس الشارع، وصور ومعاينة منظمة، ومتابعة لحد العقد.') },
    { title: this.i18n.t('شراء عقار'), body: this.i18n.t('قائمة قصيرة تناسب ميزانيتك فعلاً، وفحص ورقي للعقار قبل أي جدية.') },
    { title: this.i18n.t('تأجير'), body: this.i18n.t('إيجار سكني وتجاري، بعقد موثق ومتابعة تحصيل لو العميل طلب.') },
    { title: this.i18n.t('إدارة أملاك'), body: this.i18n.t('متابعة إيجارات وصيانة وتقارير شهرية للمالك، بمصاريف موافَق عليها مقدماً.') },
  ];
}
