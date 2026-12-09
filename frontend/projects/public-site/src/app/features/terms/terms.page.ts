import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '@marseilia/content';

@Component({
  selector: 'marseilia-terms',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container-page max-w-prose py-12">
      <h1 class="font-display text-3xl font-bold text-ink-900">{{ i18n.t('الشروط والأحكام') }}</h1>
      <div class="mt-6 space-y-4 text-ink-700">
        <p>{{ i18n.t('بيانات العقارات معروضة بغرض التعريف، وبتتأكد في المعاينة. المساحات والأسعار بتراجع قبل التعاقد.') }}</p>
        <p>{{ i18n.t('السعر المكتوب "عند الطلب" معناه إن المالك مش عايز ينشر رقم، وبيتعرف في المكالمة.') }}</p>
        <p>{{ i18n.t('الموقع على الخريطة تقريبي عند الشارع، ومش بديل عن المعاينة.') }}</p>
        <p class="text-sm text-ink-500">{{ i18n.t('الصياغة النهائية بتراجع مع مستشار قانوني قبل الإطلاق.') }}</p>
      </div>
    </section>
  `,
})
export class TermsPage {
  readonly i18n = inject(I18nService);
}
