import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';
import { SeoService } from '../shared/seo.service';

@Component({
  selector: 'marseilia-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="container-page py-24 text-center">
      <p class="font-display text-5xl font-bold text-ink-500">404</p>
      <h1 class="mt-4 text-2xl font-bold text-ink-900">{{ i18n.t('الصفحة مش موجودة') }}</h1>
      <p class="mt-2 text-ink-600">{{ i18n.t('يمكن العقار اتشال أو اللينك قديم.') }}</p>
      <div class="mt-6 flex flex-wrap justify-center gap-3">
        <a routerLink="/properties" class="btn-primary">{{ i18n.t('شوف العقارات المتاحة') }}</a>
        <a routerLink="/" class="btn-secondary">{{ i18n.t('الصفحة الرئيسية') }}</a>
      </div>
    </section>
  `,
})
export class NotFoundPage {
  readonly i18n = inject(I18nService);

  constructor() {
    inject(SeoService).setNoIndex();
  }
}
