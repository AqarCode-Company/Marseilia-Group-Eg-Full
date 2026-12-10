import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ThemeService } from '@marseilia/content';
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
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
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
      class="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-2 focus:z-50 focus:rounded-sm focus:bg-brand-900 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >تخطَّ إلى المحتوى</a
    >

    <div class="flex min-h-dvh flex-col lg:flex-row">
      <aside class="hidden w-64 shrink-0 border-e border-line bg-white p-4 lg:block">
        <div class="mb-6 flex items-center gap-2">
          <span
            class="grid size-9 place-items-center rounded-sm bg-brand-900 font-display text-sm font-bold text-white"
            >M</span
          >
          <div>
            <p class="font-display text-base font-bold text-ink-900">مرسيليا</p>
            <p class="text-xs text-ink-500">لوحة التحكم</p>
          </div>
        </div>
        <nav class="space-y-1" aria-label="التنقل الرئيسي">
          @for (item of visibleNav(); track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-ink-100 font-semibold"
              [routerLinkActiveOptions]="{ exact: item.exact }"
              class="flex items-center gap-2 rounded-sm px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-100"
            >
              <span aria-hidden="true" class="text-base">{{ item.icon }}</span>
              {{ item.label }}
            </a>
          }
        </nav>
        <p class="mt-8 text-xs leading-relaxed text-ink-500">
          كل تعديل بيتسجل باسم اللي عمله ووقته، والتقارير بتتحسب من نفس الداتا.
        </p>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="dash-header sticky top-0 z-30 border-b border-line backdrop-blur">
          <div class="flex h-14 items-center gap-3 px-4">
            <span
              class="grid size-8 place-items-center rounded-sm bg-brand-900 font-display text-xs font-bold text-white lg:hidden"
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
                  <svg
                    class="size-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path
                      d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"
                    />
                  </svg>
                } @else {
                  <svg
                    class="size-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    aria-hidden="true"
                  >
                    <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z" />
                  </svg>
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
              class="flex flex-1 gap-1 overflow-x-auto px-2 py-1"
              aria-label="التنقل الرئيسي"
            >
              @for (item of visibleNav(); track item.path) {
                <a
                  [routerLink]="item.path"
                  routerLinkActive="bg-brand-900 text-white"
                  class="whitespace-nowrap rounded-pill px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-ink-100"
                  >{{ item.label }}</a
                >
              }
            </nav>
            <span
              class="shrink-0 self-center border-s border-line px-2 text-xs text-ink-500"
              aria-hidden="true"
              >اسحب ‹</span
            >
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
  readonly theme = inject(ThemeService);
  readonly loading = LoadingState;
  readonly user = this.store.user;

  private readonly nav = [
    {
      path: '/today',
      label: 'متابعة اليوم',
      icon: '◷',
      permission: null as string | null,
      exact: true,
    },
    {
      path: '/properties',
      label: 'العقارات',
      icon: '⌂',
      permission: 'properties.read',
      exact: false,
    },
    { path: '/crm', label: 'العملاء والطلبات', icon: '☏', permission: 'leads.read', exact: false },
    { path: '/reports', label: 'التقارير', icon: '◔', permission: 'reports.read', exact: false },
    { path: '/content', label: 'المحتوى', icon: '📝', permission: 'settings.manage', exact: true },
    {
      path: '/content/news',
      label: 'الأخبار',
      icon: '📰',
      permission: 'settings.manage',
      exact: false,
    },
    {
      path: '/content/achievements',
      label: 'الإنجازات',
      icon: '🏆',
      permission: 'settings.manage',
      exact: false,
    },
    {
      path: '/directory/branches',
      label: 'فروع المجموعة',
      icon: '⌖',
      permission: 'settings.manage',
      exact: false,
    },
    {
      path: '/directory/projects',
      label: 'المشاريع',
      icon: '▦',
      permission: 'settings.manage',
      exact: false,
    },
    {
      path: '/settings',
      label: 'الإعدادات',
      icon: '⚙',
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
