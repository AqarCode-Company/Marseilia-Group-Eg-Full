import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'marseilia-privacy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container-page max-w-prose py-12">
      <h1 class="font-display text-3xl font-bold text-ink-900">سياسة الخصوصية</h1>
      <div class="mt-6 space-y-4 text-ink-700">
        <p>بنجمع أقل بيانات ممكنة: رقم الموبايل، والاسم لو كتبته، ووصف اللي بتدور عليه.</p>
        <p>بنستخدمها لغرض واحد: إننا نتواصل معاك بخصوص طلبك. مش بنبيعها ومش بنبعت رسائل تسويق من غير موافقة.</p>
        <p>الطلب بيتسجل برقم مرجعي، وتقدر تطلب مسحه في أي وقت بالتواصل معانا.</p>
        <p class="text-sm text-ink-500">
          الصياغة النهائية بتراجع مع مستشار قانوني قبل الإطلاق. النسخة دي مبدئية ومكتوبة بلغة واضحة عن قصد.
        </p>
      </div>
    </section>
  `,
})
export class PrivacyPage {}
