import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { VerificationBadgeComponent } from '@marseilia/ui';

@Component({
  selector: 'marseilia-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VerificationBadgeComponent],
  template: `
    <section class="container-page max-w-prose py-12">
      <h1 class="font-display text-3xl font-bold text-ink-900">عن مرسيليا</h1>

      <div class="mt-6 space-y-4 text-ink-700">
        <p>
          مرسيليا مكتب عقاري بيشتغل في المحلة الكبرى. طريقة الشغل بسيطة: كل عقار له كود مرجعي، والسعر إما مكتوب
          أو مكتوب إنه عند الطلب، والمكالمة بترجع في نفس يوم العمل.
        </p>
        <p>
          بنشتغل على الشارع اللي إحنا عارفينه كويس: شكري القواتلي، الإنتاج، المأمون، والشيخ محمد سلمى.
          وبنقول بصراحة لو حاجة مش في إيدينا.
        </p>
      </div>

      <div class="card mt-8 space-y-3 p-6">
        <div class="flex items-center gap-2">
          <h2 class="text-lg font-semibold text-ink-900">حالة البيانات</h2>
          <marseilia-verification-badge [status]="status()" />
        </div>
        <p class="text-sm text-ink-600">
          بيانات الشركة على الموقع متطابقة من أكتر من مصدر عام، وفي انتظار تأكيد المالك. عشان كده مش بننشر
          أسماء مشاريع أو أرقام واتساب أو مواعيد عمل غير مؤكدة.
        </p>
        <p class="text-sm text-ink-600">
          لو أنت المالك وعايز تصحح أي بيانات، <a routerLink="/contact" class="underline">كلمنا</a>.
        </p>
      </div>
    </section>
  `,
})
export class AboutPage {
  private readonly store = inject(SiteBootstrapStore);
  readonly status = () => this.store.identity()?.verificationStatus ?? 'Probable';
}
