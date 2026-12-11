import { ChangeDetectionStrategy, Component, ElementRef, Injector, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ThemeService } from '@marseilia/content';
import { IconComponent, IconName } from '@marseilia/ui';
import { AuthStore } from './auth.store';
import { LoadingState } from './loading.interceptor';

/**
 * The frame every dashboard screen lives in.
 *
 * It has to survive a 390px phone: the sidebar is a desktop affordance, so below `lg`
 * the same links become a scrollable row under the header rather than disappearing.
 * A tool with no navigation on a phone is a tool nobody uses on a phone.
 */
@Component({
  selector: 'marseilia-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './shell.component.html',
})
export class ShellComponent {
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);

  private readonly injector = inject(Injector);
  private readonly navRef = viewChild<ElementRef<HTMLElement>>('mobileNav');

  constructor() {
    // The row scrolls sideways on a phone and it opens at its start, so a screen whose pill sits
    // further along would otherwise open with its own name out of view. The delay lets the router
    // finish marking the active link before the row is moved: `inline: 'nearest'` moves it only as
    // far as it has to, and `block: 'nearest'` keeps the page from jumping.
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => setTimeout(() => this.revealActiveNavItem()));
  }

  /** Bring the active screen's pill fully into the row. Public so a test can call it: the test DOM
   *  has no layout, so the scroll itself cannot be observed there. */
  revealActiveNavItem(): void {
    const nav = this.navRef()?.nativeElement;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    active?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
  readonly theme = inject(ThemeService);
  readonly loading = LoadingState;
  readonly user = this.store.user;
  readonly sidebarCollapsed = signal(false);

  toggleSidebar(): void {
    this.sidebarCollapsed.update((v) => !v);
  }

  private readonly nav: readonly {
    path: string;
    label: string;
    icon: IconName;
    permission: string | null;
    exact: boolean;
  }[] = [
    {
      path: '/today',
      label: 'متابعة اليوم',
      icon: 'calendar-days',
      permission: null,
      exact: true,
    },
    {
      path: '/properties',
      label: 'العقارات',
      icon: 'building-2',
      permission: 'properties.read',
      exact: false,
    },
    {
      path: '/crm',
      label: 'العملاء والطلبات',
      icon: 'users',
      permission: 'leads.read',
      exact: false,
    },
    {
      path: '/reports',
      label: 'التقارير',
      icon: 'chart-column',
      permission: 'reports.read',
      exact: false,
    },
    {
      path: '/content',
      label: 'المحتوى',
      icon: 'file-text',
      permission: 'settings.manage',
      exact: true,
    },
    {
      path: '/content/news',
      label: 'الأخبار',
      icon: 'newspaper',
      permission: 'settings.manage',
      exact: false,
    },
    {
      path: '/content/achievements',
      label: 'الإنجازات',
      icon: 'trophy',
      permission: 'settings.manage',
      exact: false,
    },
    {
      path: '/directory/branches',
      label: 'فروع المجموعة',
      icon: 'map-pin',
      permission: 'settings.manage',
      exact: false,
    },
    {
      path: '/directory/projects',
      label: 'المشروعات',
      icon: 'layers',
      permission: 'settings.manage',
      exact: false,
    },
    {
      path: '/settings',
      label: 'الإعدادات',
      icon: 'settings',
      permission: 'settings.manage',
      exact: false,
    },
  ];

  /** A link to a screen the account cannot open is a link to an error page. */
  readonly visibleNav = computed(() =>
    this.nav.filter((item) => !item.permission || this.store.can(item.permission)),
  );

  /** router.url is not a signal; the header title follows navigation through events. */
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url.split('?')[0]),
    ),
    { initialValue: this.router.url.split('?')[0] },
  );

  readonly title = computed(() => {
    const url = this.currentUrl();
    const hit = [...this.nav]
      .sort((a, b) => b.path.length - a.path.length)
      .find((item) => url.startsWith(item.path));
    return hit?.label ?? 'لوحة التحكم';
  });

  logout(): void {
    void this.store.logout();
  }
}
