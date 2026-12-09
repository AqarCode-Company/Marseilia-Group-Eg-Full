import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { formatEgyptianPhone } from '@marseilia/util';

@Component({
  selector: 'marseilia-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="sticky top-0 z-40 border-b border-ink-100 bg-white/95 backdrop-blur">
      <div class="container-page flex h-16 items-center gap-4">
        <a routerLink="/" class="flex items-center gap-2" aria-label="مرسيليا - الصفحة الرئيسية">
          <span class="grid size-9 place-items-center rounded-md bg-brand-700 font-display text-lg font-bold text-white">
            د
          </span>
          <span class="font-display text-lg font-bold text-ink-900">مرسيليا</span>
          <span class="hidden text-xs text-ink-500 sm:block">المحلة الكبرى</span>
        </a>

        <nav class="hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
          @for (item of nav; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-ink-100 text-ink-900"
              class="rounded-sm px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-100"
              >{{ item.label }}</a
            >
          }
        </nav>

        <div class="ms-auto flex items-center gap-2">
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
            (click)="toggle()"
          >
            القائمة
          </button>
        </div>
      </div>

      @if (menuOpen()) {
        <nav id="mobile-nav" class="border-t border-ink-100 bg-white md:hidden" aria-label="التنقل على الموبايل">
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
  readonly menuOpen = signal(false);
  readonly phone = this.store.phone;
  readonly phoneLabel = () => formatEgyptianPhone(this.phone());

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
