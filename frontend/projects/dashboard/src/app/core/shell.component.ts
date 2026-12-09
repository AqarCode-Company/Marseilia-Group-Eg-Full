import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthStore } from './auth.store';
import { LoadingState } from './loading.interceptor';

@Component({
  selector: 'marseilia-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (loading.busy()) {
      <div class="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-brand-600" role="progressbar" aria-label="جاري التحميل"></div>
    }

    <div class="flex min-h-dvh">
      <aside class="hidden w-64 shrink-0 border-e border-ink-200 bg-white p-4 lg:block">
        <p class="mb-6 font-display text-lg font-bold text-ink-900">مرسيليا · اللوحة</p>
        <nav class="space-y-1" aria-label="التنقل">
          @for (item of nav; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-brand-50 text-brand-800"
              class="block rounded-sm px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50"
              >{{ item.label }}</a
            >
          }
        </nav>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="flex h-14 items-center gap-3 border-b border-ink-200 bg-white px-4">
          <p class="text-sm text-ink-600">
            {{ user()?.fullName ?? '...' }}
            @if (user()?.roles?.length) {
              <span class="text-ink-400">· {{ user()?.roles?.join(' / ') }}</span>
            }
          </p>
          <button type="button" class="btn-ghost ms-auto" (click)="logout()">خروج</button>
        </header>

        <main class="min-w-0 flex-1 bg-ink-50 p-4 sm:p-6">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class ShellComponent {
  private readonly store = inject(AuthStore);
  readonly loading = LoadingState;
  readonly user = this.store.user;

  readonly nav = [
    { path: '/today', label: 'متابعة اليوم' },
    { path: '/properties', label: 'العقارات' },
    { path: '/crm', label: 'العملاء والطلبات' },
    { path: '/reports', label: 'التقارير' },
    { path: '/settings', label: 'الإعدادات' },
  ];

  logout(): void {
    void this.store.logout();
  }
}
