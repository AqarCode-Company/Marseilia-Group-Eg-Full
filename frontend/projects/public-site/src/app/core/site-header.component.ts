import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { I18nService, LanguageService, SiteBootstrapStore, ThemeService } from '@marseilia/content';
import { DialogComponent, TooltipDirective } from '@marseilia/ui';
import { formatEgyptianPhone } from '@marseilia/util';
import { AccountService } from './account.service';
import { AuthModalComponent } from './auth-modal.component';
import { BrandMarkComponent } from './brand-mark.component';

export interface HeaderNavChild {
  label: string;
  path: string;
  external?: boolean;
}

export interface HeaderNavItem {
  label: string;
  path?: string;
  external?: boolean;
  children?: HeaderNavChild[];
}

@Component({
  selector: 'marseilia-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, TooltipDirective, DialogComponent, AuthModalComponent, BrandMarkComponent],
  templateUrl: './site-header.component.html',
})
export class SiteHeaderComponent {
  readonly store = inject(SiteBootstrapStore);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly theme = inject(ThemeService);
  readonly isDark = this.theme.isDark;
  readonly menuOpen = signal(false);
  readonly openDropdown = signal<string | null>(null);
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

  readonly nav: HeaderNavItem[] = [
    { label: 'عن مرسيليا', path: '/about' },
    {
      label: 'المشروعات',
      children: [
        { label: 'المشروعات الحالية', path: '/projects' },
        { label: 'الإنجازات', path: '/achievements' },
        { label: 'العقارات', path: '/properties' },
        { label: 'عن المجموعة', path: '/group' },
      ],
    },
    {
      label: 'خدماتنا',
      children: [
        { label: 'خدمات المكتب', path: '/services' },
        { label: 'اعرض عقارك', path: '/sell-or-rent' },
        { label: 'اطلب عقار', path: '/request-property' },
      ],
    },
    {
      label: 'المركز الإعلامي',
      children: [
        { label: 'الأخبار', path: '/news' },
        { label: 'معرض المشروعات', path: '/group' },
      ],
    },
    {
      label: 'علاقات المستثمرين',
      path: 'https://marseilia.com/investor-relations/',
      external: true,
    },
    {
      label: 'الحوكمة',
      path: 'https://marseilia.com/marseilia-governance/',
      external: true,
    },
    { label: 'تواصل معنا', path: '/contact' },
  ];

  readonly searchQuery = this.searchText.asReadonly();

  toggleDropdown(label: string): void {
    this.openDropdown.update((cur) => (cur === label ? null : label));
  }

  closeDropdown(): void {
    this.openDropdown.set(null);
  }

  openSearch(): void {
    this.menuOpen.set(false);
    this.openDropdown.set(null);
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

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.openDropdown()) return;
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.closeDropdown();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeDropdown();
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
    this.closeDropdown();
  }
}
