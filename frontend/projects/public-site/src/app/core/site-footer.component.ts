import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { formatEgyptianPhone } from '@marseilia/util';

@Component({
  selector: 'marseilia-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <footer class="mt-16 border-t border-ink-200 bg-white">
      <div class="container-page grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div class="space-y-3">
          <p class="font-display text-lg font-bold text-ink-900">مرسيليا</p>
          <p class="text-sm text-ink-600">
            مكتب عقاري في المحلة الكبرى. كل عقار بكود مرجعي، والسعر مكتوب أو مكتوب إنه عند الطلب.
          </p>
        </div>

        <nav aria-label="روابط الموقع" class="space-y-2 text-sm">
          <p class="font-semibold text-ink-900">الموقع</p>
          <a routerLink="/properties" class="block text-ink-600 hover:text-brand-800">العقارات</a>
          <a routerLink="/projects" class="block text-ink-600 hover:text-brand-800">المشاريع</a>
          <a routerLink="/services" class="block text-ink-600 hover:text-brand-800">خدماتنا</a>
          <a routerLink="/sell-or-rent" class="block text-ink-600 hover:text-brand-800">اعرض عقارك</a>
        </nav>

        <div class="space-y-2 text-sm">
          <p class="font-semibold text-ink-900">تواصل</p>
          @if (mobile()) {
            <a [href]="'tel:' + mobile()" class="block text-ink-600 hover:text-brand-800">
              موبايل: <bdi class="numeric">{{ mobileLabel() }}</bdi>
            </a>
          }
          @if (landline()) {
            <a [href]="'tel:' + landline()" class="block text-ink-600 hover:text-brand-800">
              أرضي: <bdi class="numeric">{{ landline() }}</bdi>
            </a>
          }
          @if (address()) {
            <p class="text-ink-600">{{ address() }}</p>
          }
        </div>

        <div class="space-y-2 text-sm">
          <p class="font-semibold text-ink-900">قانوني</p>
          <a routerLink="/privacy" class="block text-ink-600 hover:text-brand-800">سياسة الخصوصية</a>
          <a routerLink="/terms" class="block text-ink-600 hover:text-brand-800">الشروط والأحكام</a>
          <p class="pt-4 text-xs text-ink-500">
            البيانات المعروضة عن الشركة تحت التأكيد. راجع
            <a routerLink="/about" class="underline">صفحة عن مرسيليا</a>.
          </p>
        </div>
      </div>
    </footer>
  `,
})
export class SiteFooterComponent {
  private readonly store = inject(SiteBootstrapStore);
  readonly mobile = this.store.phone;
  readonly landline = this.store.landline;
  readonly address = this.store.address;
  readonly mobileLabel = () => formatEgyptianPhone(this.mobile());
}
