import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'marseilia-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-4">
      <h1 class="font-display text-2xl font-bold text-ink-900">المحتوى</h1>
      <div class="card p-6 text-sm text-ink-600">
        بلوكات الصفحات (الرئيسية، عن مرسيليا، الخدمات) بحالة تحقق لكل بلوك. النشر بيتطلب حالة مؤكدة.
      </div>
    </section>
  `,
})
export class ContentPage {}
