
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SiteBootstrapStore, ThemeService } from '@marseilia/content';
import { formatEgyptianPhone } from '@marseilia/util';

@Component({
  selector: 'marseilia-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="bg-brand-900 text-white/70">
      <div class="container-page flex h-9 items-center justify-between gap-4 text-xs">
        <div class="flex items-center gap-4">
          @if (hotline()) {
            <a [href]="'tel:' + hotline()" class="text-white/70 transition hover:text-white">
              الخط الساخن <bdi class="numeric font-semibold">{{ hotline() }}</bdi>
            </a>
          }
          @if (email()) {
            <a [href]="'mailto:' + email()" class="hidden text-white/70 transition hover:text-white sm:inline">
              <bdi>{{ email() }}</bdi>
            </a>
          }
        </div>
        <div class="flex items-center gap-3">
          @if (hours()) {
            <span class="hidden md:inline">{{ hours() }}</span>
          }
          @if (groupWebsite()) {
            <a [href]="groupWebsite()" target="_blank" rel="noopener" class="text-white/70 transition hover:text-white">
              <bdi>{{ groupWebsiteLabel() }}</bdi>
            </a>
          }
        </div>
      </div>
    </div>

    <header class="sticky top-0 z-40 border-b border-ink-200 site-header backdrop-blur">
      <div class="container-page flex h-16 items-center gap-4">
        <a routerLink="/" class="flex items-center gap-2.5" [attr.aria-label]="siteName() + ' - الصفحة الرئيسية'">
          <span
            class="grid size-9 place-items-center rounded-sm border border-accent-500 bg-brand-900 font-display text-lg font-bold text-accent-400"
            aria-hidden="true"
            >م</span
          >
          <span class="font-display text-lg font-bold leading-none text-ink-900">مرسيليا</span>
          @if (branchName()) {
            <span class="hidden text-xs text-ink-500 sm:block">{{ branchName() }}</span>
          }
        </a>

        <nav class="hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
          @for (item of nav; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="text-ink-900 after:scale-x-100"
              class="relative rounded-sm px-3 py-2 text-sm font-medium text-ink-700 transition-colors hover:text-ink-900 after:absolute after:inset-x-3 after:-bottom-0.5 after:h-px after:origin-right after:scale-x-0 after:bg-accent-500 after:transition-transform"
              >{{ item.label }}</a
            >
          }
        </nav>

        <div class="ms-auto flex items-center gap-2">
          <button
            type="button"
            class="btn-ghost px-2"
            (click)="theme.toggle()"
            [attr.aria-label]="isDark() ? 'الوضع الفاتح' : 'الوضع الداكن'"
            [attr.aria-pressed]="isDark()"
            [attr.title]="isDark() ? 'الوضع الفاتح' : 'الوضع الداكن'"
          >
            @if (isDark()) {
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <circle cx="12" cy="12" r="4.2" />
                <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5 8.6 8.6 0 1 0 20.5 14.6Z" />
              </svg>
            }
          </button>
          @if (phone()) {
            <a [href]="'tel:' + phone()" class="btn-secondary hidden sm:inline-flex">
              <bdi class="numeric">{{ phoneLabel() }}</bdi>
            </a>
          }
          <a routerLink="/request-property" class="btn-primary">اطلب عقار</a>
          <button
            type="button"
            class="btn-ghost md:hidden"
            [attr.aria-expanded]="menuOpen()"
            aria-controls="mobile-nav"
            aria-label="القائمة"
            (click)="toggle()"
          >
            <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>

      @if (menuOpen()) {
        <nav id="mobile-nav" class="border-t border-ink-200 bg-white md:hidden" aria-label="التنقل على الموبايل">
          <ul class="container-page flex flex-col py-2">
            @for (item of nav; track item.path) {
              <li>
                <a [routerLink]="item.path" class="block rounded-sm px-3 py-3 text-sm text-ink-800" (click)="close()">{{
                  item.label
                }}</a>
              </li>
            }
          </ul>
        </nav>
      }
    </header>
  `,
})
export class SiteHeaderComponent {
  private readonly store = inject(SiteBootstrapStore);
  readonly theme = inject(ThemeService);
  readonly isDark = this.theme.isDark;
  readonly menuOpen = signal(false);
  readonly siteName = this.store.siteName;
  readonly branchName = this.store.branchName;
  readonly phone = this.store.phone;
  readonly phoneLabel = () => formatEgyptianPhone(this.phone());
  readonly hotline = this.store.hotline;
  readonly email = this.store.email;
  readonly hours = this.store.hours;
  readonly groupWebsite = this.store.groupWebsite;
  readonly groupWebsiteLabel = this.store.groupWebsiteLabel;

  readonly nav = [
    { path: '/properties', label: 'العقارات' },
    { path: '/projects', label: 'المشاريع' },
    { path: '/services', label: 'خدماتنا' },
    { path: '/sell-or-rent', label: 'اعرض عقارك' },
    { path: '/about', label: 'عن مرسيليا' },
    { path: '/contact', label: 'تواصل معنا' },
  ];

  toggle(): void {
    this.menuOpen.update((v) => !v);
  }

  close(): void {
    this.menuOpen.set(false);
  }
}
