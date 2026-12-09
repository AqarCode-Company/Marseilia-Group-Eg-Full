import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteHeaderComponent } from './core/site-header.component';
import { SiteFooterComponent } from './core/site-footer.component';
import { SeoService } from './shared/seo.service';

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
  `,
})
/**
 * The shell. When the one bootstrap call fails, the page simply renders what it has: the
 * contact slots are absent rather than filled with a guess, and nothing is announced. A
 * visitor who came to read about the branch should not be shown a failure banner, and a
 * prerendered page that was built with the data must never acquire one afterwards.
 */
export class App {
  constructor() {
    inject(SeoService).init();
  }
}
