import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { SiteHeaderComponent } from './core/site-header.component';
import { SiteFooterComponent } from './core/site-footer.component';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SiteHeaderComponent, SiteFooterComponent],
  template: `
    <marseilia-site-header />
    <main id="main" class="min-h-[60vh]">
      <router-outlet />
    </main>
    <marseilia-site-footer />
    @if (store.error()) {
      <div
        role="status"
        class="fixed bottom-4 start-4 end-4 rounded-md bg-warning-50 px-4 py-3 text-sm text-warning-700 shadow-md sm:end-auto"
      >
        {{ store.error() }} بعض بيانات التواصل مخفية لحد ما الاتصال يرجع.
      </div>
    }
  `,
})
export class App {
  protected readonly store = inject(SiteBootstrapStore);
}
