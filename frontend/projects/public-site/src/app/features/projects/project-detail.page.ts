import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';

@Component({
  selector: 'marseilia-project-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="container-page py-12">
      <h1 class="font-display text-2xl font-bold text-ink-900">{{ i18n.t('تفاصيل المشروع') }}</h1>
      <p class="mt-3 max-w-prose text-ink-700">
        بيانات المشروع مش منشورة لحد ما تتأكد من المالك. لو مهتم بمشروع معين، ابعتلنا اسمه وهنرجعلك بالمتاح
        فعلاً.
      </p>
      <a routerLink="/request-property" class="btn-primary mt-6">{{ i18n.t('اطلب تفاصيل مشروع') }}</a>
    </section>
  `,
})
export class ProjectDetailPage {
  readonly i18n = inject(I18nService);

  protected readonly store = inject(SiteBootstrapStore);
}
