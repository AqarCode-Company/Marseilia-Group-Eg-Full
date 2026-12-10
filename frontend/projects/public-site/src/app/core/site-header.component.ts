import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { I18nService, LanguageService, SiteBootstrapStore, ThemeService } from '@marseilia/content';
import { DialogComponent, TooltipDirective } from '@marseilia/ui';
import { formatEgyptianPhone } from '@marseilia/util';
import { AccountService } from './account.service';
import { AuthModalComponent } from './auth-modal.component';
import { BrandMarkComponent } from './brand-mark.component';

@Component({
  selector: 'marseilia-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, TooltipDirective, DialogComponent, AuthModalComponent, BrandMarkComponent],
  templateUrl: './site-header.component.html',
})
export class SiteHeaderComponent {
  readonly store = inject(SiteBootstrapStore);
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
    { path: '/about', label: 'عن مرسيليا' },
    { path: '/projects', label: 'المشروعات' },
    { path: '/properties', label: 'العقارات' },
    { path: '/services', label: 'خدماتنا' },
    { path: '/sell-or-rent', label: 'اعرض عقارك' },
    { path: '/news', label: 'الأخبار' },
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
