import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { GROUP_PROJECT_SHOTS } from '../../shared/group-projects';
import { EmptyStateComponent, RevealDirective } from '@marseilia/ui';

@Component({
  selector: 'marseilia-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, RevealDirective],
  template: `
    <section class="border-b border-ink-200 bg-ink-0">
      <div class="container-page section-tight">
        <p class="eyebrow">{{ i18n.t('المشاريع') }}</p>
        <h1 class="mt-3 font-display text-3xl font-bold text-ink-900 sm:text-4xl">{{ i18n.t('مشروعات المجموعة') }}</h1>
        <p class="mt-4 max-w-prose text-ink-600">
          {{ i18n.t('المشروعات المنشورة على الموقع الرسمي لمجموعة مرسيليا. دي مشروعات المجموعة، ومكتبنا فرع تابع للمجموعة، ومش واحد من الفروع المذكورة في القائمة.') }}
        </p>
      </div>
    </section>

    <section appReveal class="section">
      <div class="container-page">
        <div class="grid grid-gap sm:grid-cols-2 lg:grid-cols-3">
          @for (shot of shots; track shot.src; let i = $index) {
            <figure appReveal [appReveal]="i" class="card card-hover overflow-hidden">
              <div class="card-media aspect-[3/2] overflow-hidden">
                <img
                  [src]="shot.src"
                  [srcset]="shot.srcset"
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  [attr.alt]="i18n.t(shot.alt)"
                  loading="lazy"
                  decoding="async"
                  class="h-full w-full object-cover"
                />
              </div>
              <figcaption class="px-4 py-3 text-sm font-semibold text-ink-900">{{ i18n.t(shot.caption) }}</figcaption>
            </figure>
          }
        </div>

        @if (!showProjects()) {
          <div class="mt-10">
            <marseilia-empty-state
              [title]="i18n.t('قائمة المشاريع الكاملة تحت التأكيد')"
              [message]="i18n.t('أسماء المشروعات وأسعارها على صفحات المجموعة بتتحدث من عندهم. اللي فوق صور منشورة على موقع المجموعة، والتفاصيل الرسمية بنرجعها لموقعهم.')"
            >
              <a routerLink="/group" class="btn-primary">{{ i18n.t('صفحة المجموعة') }}</a>
            </marseilia-empty-state>
          </div>
        }
      </div>
    </section>
  `,
})
export class ProjectsPage {
  readonly i18n = inject(I18nService);
  private readonly store = inject(SiteBootstrapStore);
  readonly showProjects = this.store.showProjects;
  readonly shots = GROUP_PROJECT_SHOTS;
}
