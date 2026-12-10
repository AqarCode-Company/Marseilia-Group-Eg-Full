import { ChangeDetectionStrategy, Component, ElementRef, Injector, computed, inject, viewChild } from '@angular/core';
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
  template: `
    @if (loading.busy()) {
      <div
        class="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-accent-500"
        role="progressbar"
        aria-label="جاري التحميل"
      ></div>
    }

    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-brand-solid focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >تخطَّ إلى المحتوى</a
    >

    <!-- Below lg the whole page scrolls, because the sidebar is not there. From lg up the frame is
         one viewport tall and the two columns scroll inside themselves: the sidebar stays put while
         a long screen scrolls beside it, and a sidebar taller than the viewport scrolls on its own
         rather than being cut off. -->
    <div class="flex min-h-dvh flex-col lg:h-dvh lg:flex-row lg:overflow-hidden">
      <aside
        class="hidden w-64 shrink-0 border-e border-white/10 bg-brand-900 p-4 text-white lg:block lg:h-dvh lg:overflow-y-auto lg:overscroll-contain"
        tabindex="0"
        aria-label="الشريط الجانبي"
      >
        <div class="mb-6 flex items-center gap-3 border-b border-white/10 pb-4">
          <span
            class="grid size-10 place-items-center rounded-xl border border-accent-500/40 bg-brand-950 font-display text-sm font-bold text-accent-400"
            >M</span
          >
          <div>
            <p class="font-display text-base font-bold text-white">مرسيليا</p>
            <p class="text-xs text-accent-400">لوحة التحكم</p>
          </div>
        </div>
        <nav class="space-y-1" aria-label="التنقل الرئيسي">
          @for (item of visibleNav(); track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-accent-500 text-on-accent font-semibold"
              [routerLinkActiveOptions]="{ exact: item.exact }"
              class="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <marseilia-icon [name]="item.icon" size="md" />
              {{ item.label }}
            </a>
          }
        </nav>
        <p class="mt-8 text-xs leading-relaxed text-white/55">
          كل تعديل بيتسجل باسم اللي عمله ووقته، والتقارير بتتحسب من نفس الداتا.
        </p>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col lg:h-dvh lg:overflow-y-auto">
        <header class="dash-header sticky top-0 z-30 border-b border-line backdrop-blur-md">
          <div class="flex h-14 items-center gap-3 px-4">
            <span
              class="grid size-8 place-items-center rounded-xl border border-accent-500/40 bg-brand-900 font-display text-xs font-bold text-accent-400 lg:hidden"
              >M</span
            >
            <p class="min-w-0 truncate text-sm font-semibold text-ink-900">
              {{ title() }}
            </p>

            <div class="ms-auto flex items-center gap-1">
              <button
                type="button"
                class="btn-ghost min-h-9 px-2"
                [attr.aria-label]="theme.isDark() ? 'الوضع النهاري' : 'الوضع الليلي'"
                [attr.title]="theme.isDark() ? 'الوضع النهاري' : 'الوضع الليلي'"
                (click)="theme.toggle()"
              >
                @if (theme.isDark()) {
                  <marseilia-icon name="sun" size="md" />
                } @else {
                  <marseilia-icon name="moon" size="md" />
                }
              </button>

              <span class="hidden max-w-40 truncate text-sm text-ink-600 sm:block">
                {{ user()?.fullName ?? '...' }}
              </span>
              <button type="button" class="btn-ghost min-h-9 px-3" (click)="logout()">خروج</button>
            </div>
          </div>

          <!-- On a phone the navigation scrolls sideways. The word at its edge is the sign of that:
               a pill row that clips with nothing beside it reads as a short menu, not a scrollable one. -->
          <div class="flex items-stretch border-t border-line lg:hidden">
            <nav
              #mobileNav
              class="flex flex-1 gap-1 overflow-x-auto px-2 py-1"
              aria-label="التنقل الرئيسي"
            >
              @for (item of visibleNav(); track item.path) {
                <a
                  [routerLink]="item.path"
                  routerLinkActive="bg-brand-solid text-white"
                  ariaCurrentWhenActive="page"
                  class="whitespace-nowrap rounded-pill px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-ink-100"
                  >{{ item.label }}</a
                >
              }
            </nav>
          </div>
        </header>

        <main id="main" class="min-w-0 flex-1 bg-ink-50 p-4 sm:p-6">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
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
