import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../shared/seo.service';

@Component({
  selector: 'marseilia-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="container-page py-24 text-center">
      <p class="font-display text-5xl font-bold text-brand-700">404</p>
      <h1 class="mt-4 text-2xl font-bold text-ink-900">الصفحة مش موجودة</h1>
      <p class="mt-2 text-ink-600">يمكن العقار اتشال أو اللينك قديم.</p>
      <div class="mt-6 flex flex-wrap justify-center gap-3">
        <a routerLink="/properties" class="btn-primary">شوف العقارات المتاحة</a>
        <a routerLink="/" class="btn-secondary">الصفحة الرئيسية</a>
      </div>
    </section>
  `,
})
export class NotFoundPage {
  constructor() {
    inject(SeoService).setNoIndex();
  }
}
