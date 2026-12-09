
import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { I18nService, LanguageService, SiteBootstrapStore, ThemeService } from '@marseilia/content';
import { TooltipDirective } from '@marseilia/ui';
import { AuthModalComponent } from './auth-modal.component';
import { AccountService } from './account.service';
import { formatEgyptianPhone } from '@marseilia/util';

@Component({
  selector: 'marseilia-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, TooltipDirective, AuthModalComponent],
  template: `
    <div class="bg-brand-900 text-white/70">
      <div class="container-page flex h-9 items-center justify-between gap-4 text-xs">
        <div class="flex items-center gap-4">
          @if (hotline()) {
            <a [href]="'tel:' + hotline()" class="text-white/70 transition hover:text-white">
              {{ i18n.t('الخط الساخن') }} <bdi class="numeric font-semibold">{{ hotline() }}</bdi>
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
      <div class="container-page flex h-20 items-center gap-4">
        <a routerLink="/" class="flex shrink-0 items-center gap-2.5" [attr.aria-label]="siteName() + ' - ' + i18n.t('الصفحة الرئيسية')">
          <!-- The group's own logo, the exact file their site serves, at 67x56 CSS pixels (half of
               its 168x140 source, so it is only ever scaled down and never redrawn). The file is a
               light grey mark on transparency, so it sits on a dark plate: the plate is ours, the
               mark is theirs, untouched. -->
          <span class="grid shrink-0 place-items-center rounded-lg bg-ink-950 p-1.5">
            <img
              src="/img/brand/marseilia-logo.png"
              width="67"
              height="56"
              alt=""
              loading="eager"
              decoding="async"
              class="h-[44px] w-[53px] object-contain sm:h-[56px] sm:w-[67px]"
            />
          </span>
          <!-- On a phone the logo carries the brand on its own, and in English the logo's own wordmark
               does, which leaves the row room for the longer English navigation. -->
          @if (language.isArabic()) {
            <span class="hidden font-display text-lg font-bold leading-none text-ink-900 sm:inline">مرسيليا</span>
          }
          @if (branchName()) {
            <span class="hidden whitespace-nowrap text-xs text-ink-500 lg:block">{{ branchName() }}</span>
          }
        </a>

        <nav class="hidden items-center gap-0.5 xl:flex" [attr.aria-label]="i18n.t('التنقل الرئيسي')">
          @for (item of nav; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="text-ink-900 after:scale-x-100"
              class="relative whitespace-nowrap rounded-sm px-1.5 py-2 text-sm font-medium text-ink-700 transition-colors hover:text-ink-900 after:absolute after:inset-x-2 after:-bottom-0.5 after:h-px after:origin-right after:scale-x-0 after:bg-accent-500 after:transition-transform"
              >{{ i18n.t(item.label) }}</a
            >
          }
        </nav>

        <div class="ms-auto flex items-center gap-1 sm:gap-1.5 lg:gap-2">
          @if (store.canSwitchLanguage()) {
            <button
              type="button"
              class="btn-ghost px-1.5 text-sm font-semibold sm:px-2"
              (click)="switchLanguage()"
              [attr.aria-label]="language.isArabic() ? 'English version' : 'النسخة العربية'"
              [appTooltip]="language.isArabic() ? 'English version' : 'النسخة العربية'"
            >
              {{ language.otherLabel() }}
            </button>
          }
          <button
            type="button"
            class="btn-ghost px-1.5 sm:px-2"
            (click)="authOpen.set(true)"
            [attr.aria-label]="account.isSignedIn() ? i18n.t('حسابي') : i18n.t('تسجيل الدخول أو حساب جديد')"
            [appTooltip]="account.isSignedIn() ? i18n.t('حسابي') : i18n.t('تسجيل الدخول')"
          >
            <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
              <circle cx="12" cy="8.5" r="3.6" />
              <path d="M4.8 20c1.3-3.6 4-5.4 7.2-5.4s5.9 1.8 7.2 5.4" stroke-linecap="round" />
            </svg>
          </button>
          <button
            type="button"
            class="btn-ghost px-1.5 sm:px-2"
            (click)="openSearch()"
            [attr.aria-label]="i18n.t('ابحث في العقارات')"
            [appTooltip]="i18n.t('ابحث في العقارات')"
          >
            <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" stroke-linecap="round" />
            </svg>
          </button>
          <button
            type="button"
            class="btn-ghost px-1.5 sm:px-2"
            (click)="theme.toggle()"
            [attr.aria-label]="isDark() ? i18n.t('الوضع الفاتح') : i18n.t('الوضع الداكن')"
            [attr.aria-pressed]="isDark()"
            [appTooltip]="isDark() ? i18n.t('الوضع الفاتح') : i18n.t('الوضع الداكن')"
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
            <a [href]="'tel:' + phone()" class="btn-secondary hidden whitespace-nowrap px-3 sm:inline-flex lg:px-4">
              <bdi class="numeric">{{ phoneLabel() }}</bdi>
            </a>
          }
          <a routerLink="/request-property" class="btn-primary hidden shrink-0 whitespace-nowrap px-3 text-sm sm:inline-flex sm:px-4 sm:text-base lg:px-5">{{ i18n.t('اطلب عقار') }}</a>
          <button
            type="button"
            class="btn-ghost px-1.5 xl:hidden sm:px-2"
            [attr.aria-expanded]="menuOpen()"
            aria-controls="mobile-nav"
            [attr.aria-label]="i18n.t('القائمة')"
            (click)="toggle()"
          >
            <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>

      @if (menuOpen()) {
        <nav id="mobile-nav" class="border-t border-ink-200 bg-white xl:hidden" [attr.aria-label]="i18n.t('التنقل على الموبايل')">
          <ul class="container-page flex flex-col py-2">
            @for (item of nav; track item.path) {
              <li>
                <a [routerLink]="item.path" class="block rounded-sm px-3 py-3 text-sm text-ink-800" (click)="close()">{{
                  item.label
                }}</a>
              </li>
            }
            <li class="mt-2 flex flex-col gap-2 px-3 pb-3">
              <a routerLink="/request-property" class="btn-primary w-full" (click)="close()">{{ i18n.t('اطلب عقار') }}</a>
              @if (phone()) {
                <a [href]="'tel:' + phone()" class="btn-secondary w-full">
                  <bdi class="numeric">{{ phoneLabel() }}</bdi>
                </a>
              }
            </li>
          </ul>
        </nav>
      }
      @if (searchOpen()) {
        <div
          class="fixed inset-0 z-50 flex items-start justify-center p-4 pt-24 sm:pt-32"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="i18n.t('البحث في العقارات')"
        >
          <div class="modal-backdrop absolute inset-0 bg-brand-950/60 backdrop-blur-sm" (click)="closeSearch()"></div>
          <div class="modal-panel relative w-full max-w-xl rounded-lg bg-white p-4 shadow-xl ring-1 ring-line sm:p-6">
            <button
              type="button"
              class="btn-ghost absolute end-2 top-2 px-2"
              (click)="closeSearch()"
              [attr.aria-label]="i18n.t('إغلاق البحث')"
            >
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
              </svg>
            </button>

            <form class="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center" (submit)="submitSearch($event)">
              <label class="sr-only" for="header-q">{{ i18n.t('بتدور على إيه؟') }}</label>
              <input
                id="header-q"
                name="q"
                class="field flex-1"
                [placeholder]="i18n.t('مثال: شقة ٣ غرف في شارع الإنتاج')"
                [value]="searchQuery()"
                (input)="onSearchInput($event)"
              />
              <button type="submit" class="btn-accent">{{ i18n.t('ابحث') }}</button>
            </form>

            <div class="mt-4 flex flex-wrap gap-2 text-sm">
              <a routerLink="/properties" [queryParams]="{ listingType: 'sale' }" class="chip" (click)="closeSearch()">{{ i18n.t('عقارات للبيع') }}</a>
              <a routerLink="/properties" [queryParams]="{ listingType: 'rent' }" class="chip" (click)="closeSearch()">{{ i18n.t('عقارات للإيجار') }}</a>
              <a routerLink="/request-property" class="chip" (click)="closeSearch()">{{ i18n.t('اطلب عقار') }}</a>
            </div>

            @if (hotline() || phone()) {
              <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 pt-4 text-sm">
                <span class="text-ink-600">{{ i18n.t('أو كلم الفرع على طول') }}</span>
                <span class="flex items-center gap-2">
                  @if (hotline()) {
                    <a [href]="'tel:' + hotline()" class="btn-secondary"><bdi class="numeric">{{ hotline() }}</bdi></a>
                  }
                  @if (phone()) {
                    <a [href]="'tel:' + phone()" class="btn-secondary"><bdi class="numeric">{{ phoneLabel() }}</bdi></a>
                  }
                </span>
              </div>
            }
          </div>
        </div>
      }
      @if (authOpen()) {
        <marseilia-auth-modal (close)="authOpen.set(false)" />
      }
    </header>
  `,
})
export class SiteHeaderComponent {
  readonly store = inject(SiteBootstrapStore);

  /**
   * The inline navigation starts at xl, in both languages, and the drawer carries it below that.
   * The English labels are much longer than the Arabic ones ("List your property", "About
   * Marseilia"), and once the logo plate, the four header icons, the phone number and the CTA are
   * in the row there is no width left for the navigation at md and lg: the row overflowed and the
   * flexbox squeezed the logo anchor, which is what put the navigation under the plate.
   */
  private readonly router = inject(Router);
  readonly theme = inject(ThemeService);
  readonly isDark = this.theme.isDark;
  readonly menuOpen = signal(false);
  readonly searchOpen = signal(false);
  readonly authOpen = signal(false);
  readonly account = inject(AccountService);
  readonly language = inject(LanguageService);
  readonly i18n = inject(I18nService);
  private readonly searchText = signal('');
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

  readonly searchQuery = this.searchText.asReadonly();

  openSearch(): void {
    this.menuOpen.set(false);
    this.searchOpen.set(true);
  }

  closeSearch(): void {
    this.searchOpen.set(false);
  }

  onSearchInput(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
  }

  submitSearch(event: Event): void {
    event.preventDefault();
    const q = this.searchText().trim();
    this.closeSearch();
    void this.router.navigate(['/properties'], { queryParams: q ? { q } : {} });
  }

  /** Escape closes whichever panel is open. */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeSearch();
    this.close();
  }

  switchLanguage(): void {
    void this.store.switchLanguage(this.language.isArabic() ? 'en' : 'ar');
  }

  toggle(): void {
    this.menuOpen.update((v) => !v);
  }

  close(): void {
    this.menuOpen.set(false);
  }
}
