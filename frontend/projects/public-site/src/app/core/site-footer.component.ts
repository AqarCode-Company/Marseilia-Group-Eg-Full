
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService, SiteBootstrapStore } from '@marseilia/content';
import { formatEgyptianPhone } from '@marseilia/util';

@Component({
  selector: 'marseilia-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <footer class="mt-16 border-t border-ink-200 bg-brand-900 text-white/85">
      <div class="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div class="space-y-3">
          <div class="flex items-center gap-2.5">
            <!-- The same official logo file as the header, at the same 84x70 CSS pixels. -->
            <img
              src="/img/brand/marseilia-logo.png"
              width="67"
              height="56"
              alt=""
              loading="lazy"
              decoding="async"
              class="h-[56px] w-[67px] shrink-0 object-contain"
            />
            <span class="font-display text-lg font-bold text-white">{{ i18n.t('مرسيليا') }}</span>
          </div>
          @if (relation()) {
            <p class="text-sm text-white/75">{{ relation() }}</p>
          }
          @if (services()) {
            <p class="text-xs leading-relaxed text-white/65">{{ services() }}</p>
          }
        </div>

        <nav [attr.aria-label]="i18n.t('روابط الموقع')" class="space-y-2 text-sm">
          <p class="font-semibold text-white">{{ i18n.t('الموقع') }}</p>
          <a routerLink="/properties" class="block text-white/75 hover:text-accent-300">{{ i18n.t('العقارات') }}</a>
          <a routerLink="/projects" class="block text-white/75 hover:text-accent-300">{{ i18n.t('المشاريع') }}</a>
          <a routerLink="/services" class="block text-white/75 hover:text-accent-300">{{ i18n.t('خدماتنا') }}</a>
          <a routerLink="/sell-or-rent" class="block text-white/75 hover:text-accent-300">{{ i18n.t('اعرض عقارك') }}</a>
          <a routerLink="/about" class="block text-white/75 hover:text-accent-300">{{ i18n.t('عن مرسيليا') }}</a>
        </nav>

        <div class="space-y-2 text-sm">
          <p class="font-semibold text-white">{{ i18n.t('تواصل') }}</p>
          @if (hotline()) {
            <a [href]="'tel:' + hotline()" class="block text-white/75 hover:text-accent-300">
              {{ i18n.t('الخط الساخن') }} <bdi class="numeric">{{ hotline() }}</bdi>
            </a>
          }
          @for (number of mobiles(); track number) {
            <a [href]="'tel:' + number" class="block text-white/75 hover:text-accent-300">
              <bdi class="numeric">{{ format(number) }}</bdi>
            </a>
          }
          @if (landline()) {
            <a [href]="'tel:' + landline()" class="block text-white/75 hover:text-accent-300">
              <bdi class="numeric">{{ landline() }}</bdi>
            </a>
          }
          @if (email()) {
            <a [href]="'mailto:' + email()" class="block text-white/75 hover:text-accent-300">
              <bdi>{{ email() }}</bdi>
            </a>
          }
          @if (addressFull()) {
            <p class="text-white/65">{{ addressFull() }}</p>
          }
          @if (hours()) {
            <p class="text-white/65">{{ hours() }}</p>
          }
        </div>

        <div class="space-y-2 text-sm">
          <p class="font-semibold text-white">{{ i18n.t('قانوني') }}</p>
          <a routerLink="/privacy" class="block text-white/75 hover:text-accent-300">{{ i18n.t('سياسة الخصوصية') }}</a>
          <a routerLink="/terms" class="block text-white/75 hover:text-accent-300">{{ i18n.t('الشروط والأحكام') }}</a>
          @if (groupWebsite()) {
            <a [href]="groupWebsite()" target="_blank" rel="noopener" class="block text-accent-300 hover:text-accent-200">
              <bdi>{{ groupWebsiteLabel() }}</bdi>
            </a>
          }
        </div>
      </div>

      <div class="border-t border-white/10">
        <div class="container-page flex flex-wrap items-center justify-between gap-2 py-4 text-xs text-white/55">
          <p>© {{ year }} {{ siteName() }}</p>
          @if (groupWebsite()) {
            <a [href]="groupWebsite()" target="_blank" rel="noopener" class="hover:text-accent-300">
              <bdi>{{ groupWebsiteLabel() }}</bdi>
            </a>
          }
        </div>
      </div>
    </footer>
  `,
})
export class SiteFooterComponent {
  private readonly store = inject(SiteBootstrapStore);
  readonly i18n = inject(I18nService);
  readonly year = new Date().getFullYear();
  readonly siteName = this.store.siteName;
  readonly hotline = this.store.hotline;
  readonly email = this.store.email;
  readonly landline = this.store.landline;
  readonly addressFull = this.store.addressFull;
  readonly hours = this.store.hours;
  readonly relation = this.store.relation;
  readonly services = this.store.services;
  readonly groupWebsite = this.store.groupWebsite;
  readonly groupWebsiteLabel = this.store.groupWebsiteLabel;
  readonly format = (value: string) => formatEgyptianPhone(value);

  readonly mobiles = () => {
    const contact = this.store.contact();
    if (!contact) return [] as string[];
    return [contact.phoneMobile, contact.phoneMobileAlt, contact.phoneMobileAlt2].filter(
      (value): value is string => !!value,
    );
  };
}
