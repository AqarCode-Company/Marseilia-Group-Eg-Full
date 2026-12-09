import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18nService } from '@marseilia/content';

@Component({
  selector: 'marseilia-privacy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container-page max-w-prose py-12">
      <h1 class="font-display text-3xl font-bold text-ink-900">{{ i18n.t('سياسة الخصوصية') }}</h1>
      <div class="mt-6 space-y-4 text-ink-700">
        <p>{{ i18n.t('بنجمع أقل بيانات ممكنة: رقم الموبايل، والاسم لو كتبته، ووصف اللي بتدور عليه.') }}</p>
        <p>{{ i18n.t('بنستخدمها لغرض واحد: إننا نتواصل معاك بخصوص طلبك. مش بنبيعها ومش بنبعت رسائل تسويق من غير موافقة.') }}</p>
        <p>{{ i18n.t('الطلب بيتسجل برقم مرجعي، وتقدر تطلب مسحه في أي وقت بالتواصل معانا.') }}</p>
        <p class="text-sm text-ink-500">
          {{ i18n.t('الصياغة النهائية بتراجع مع مستشار قانوني قبل الإطلاق. النسخة دي مبدئية ومكتوبة بلغة واضحة عن قصد.') }}
        </p>
      </div>
    </section>
  `,
})
export class PrivacyPage {
  readonly i18n = inject(I18nService);
}
