import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { EmptyStateComponent } from '@marseilia/ui';

@Component({
  selector: 'marseilia-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <section class="container-page py-12">
      <h1 class="font-display text-3xl font-bold text-ink-900">المشاريع</h1>

      @if (!showProjects()) {
        <div class="mt-6">
          <marseilia-empty-state
            title="صفحة المشاريع تحت التأكيد"
            message="علاقة المكتب بالمشاريع المطروحة لسه بتتأكد من المالك، ومش هننشر أسماء مشاريع أو أسعار مش مؤكدة."
          >
            <a routerLink="/properties" class="btn-primary">شوف العقارات المتاحة</a>
          </marseilia-empty-state>
        </div>
      } @else {
        <p class="mt-2 text-sm text-ink-600">المشاريع المؤكدة فقط تظهر هنا.</p>
      }
    </section>
  `,
})
export class ProjectsPage {
  private readonly store = inject(SiteBootstrapStore);
  readonly showProjects = this.store.showProjects;
}
