import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'marseilia-services',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="container-page py-12">
      <h1 class="font-display text-3xl font-bold text-ink-900">خدماتنا</h1>
      <p class="mt-2 max-w-prose text-ink-600">
        بنشتغل على أربع حاجات، وكل واحدة ليها خطوات واضحة ومسؤول واحد.
      </p>

      <div class="mt-8 grid gap-5 sm:grid-cols-2">
        @for (service of services; track service.title) {
          <article class="card space-y-2 p-6">
            <h2 class="text-lg font-semibold text-ink-900">{{ service.title }}</h2>
            <p class="text-sm text-ink-600">{{ service.body }}</p>
          </article>
        }
      </div>

      <div class="mt-10 flex flex-wrap gap-3">
        <a routerLink="/sell-or-rent" class="btn-primary">اعرض عقارك</a>
        <a routerLink="/request-property" class="btn-secondary">اطلب عقار</a>
      </div>
    </section>
  `,
})
export class ServicesPage {
  readonly services = [
    { title: 'بيع عقار', body: 'تسعير مبني على صفقات فعلية في نفس الشارع، وصور ومعاينة منظمة، ومتابعة لحد العقد.' },
    { title: 'شراء عقار', body: 'قائمة قصيرة تناسب ميزانيتك فعلاً، وفحص ورقي للعقار قبل أي جدية.' },
    { title: 'تأجير', body: 'إيجار سكني وتجاري، بعقد موثق ومتابعة تحصيل لو العميل طلب.' },
    { title: 'إدارة أملاك', body: 'متابعة إيجارات وصيانة وتقارير شهرية للمالك، بمصاريف موافَق عليها مقدماً.' },
  ];
}
