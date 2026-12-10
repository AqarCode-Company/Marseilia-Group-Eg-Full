import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService, LanguageService } from '@marseilia/content';
import { ProjectsApiService } from '@marseilia/data-access';
import { ProjectSummary } from '@marseilia/models';
import { EmptyStateComponent, IconComponent, RevealDirective } from '@marseilia/ui';
import { GROUP_PROJECT_SHOTS } from '../../shared/group-projects';
import { projectStatusLabel } from '../../shared/project-status';

@Component({
  selector: 'marseilia-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, RevealDirective, IconComponent],
  template: `
    <section class="border-b border-ink-200 bg-ink-0">
      <div class="container-page section-tight">
        <p class="eyebrow">{{ i18n.t('المشروعات') }}</p>
        <h1 class="mt-3 font-display text-3xl font-bold text-ink-900 sm:text-4xl">{{ i18n.t('مشروعات المجموعة') }}</h1>
        <p class="mt-4 max-w-prose text-ink-600">
          {{ i18n.t('المشروعات المنشورة على الموقع الرسمي لمجموعة مرسيليا. دي مشروعات المجموعة، ومكتبنا فرع تابع لمرسيليا جروب، ومش واحد من الفروع المذكورة في القائمة.') }}
        </p>
      </div>
    </section>

    @if (projects().length) {
      <section appReveal class="section">
        <div class="container-page">
          <h2 class="font-display text-2xl font-bold text-ink-900">{{ i18n.t('قائمة المشروعات') }}</h2>
          <div class="mt-6 grid grid-gap sm:grid-cols-2 lg:grid-cols-3">
            @for (project of projects(); track project.slug; let i = $index) {
              <a
                [routerLink]="['/projects', project.slug]"
                appReveal
                [appReveal]="i"
                class="card card-hover flex flex-col gap-2 p-5"
              >
                <span class="font-display text-lg font-bold text-ink-900">{{ name(project) }}</span>
                @if (excerpt(project)) {
                  <span class="truncate text-sm text-ink-600">{{ excerpt(project) }}</span>
                }
                @if (place(project)) {
                  <span class="text-sm text-ink-600">{{ place(project) }}</span>
                }
                @if (status(project)) {
                  <span class="mt-1 w-fit rounded-full bg-brand-tint-soft px-3 py-1 text-xs font-semibold text-brand-800">
                    {{ status(project) }}
                  </span>
                }
                @if (project.developerNameAr || project.developerNameEn) {
                  <span class="text-sm text-ink-500">{{ i18n.t('المطور') }}: {{ developer(project) }}</span>
                }
                <span class="mt-auto flex items-center gap-1 pt-3 text-sm font-semibold text-brand-700">
                  {{ i18n.t('تفاصيل المشروع') }}
                  <!-- Reading order: the arrow points the way the page reads, so it flips in LTR. -->
                  <marseilia-icon name="arrow-left" size="sm" class="ltr:rotate-180" />
                </span>
              </a>
            }
          </div>
        </div>
      </section>
    }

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
              [title]="i18n.t('قائمة المشروعات الكاملة تحت التأكيد')"
              [message]="i18n.t('أسماء المشروعات وأسعارها على صفحات المجموعة بتتحدّث من عندهم. اللي فوق صور منشورة على موقع المجموعة، والتفاصيل الرسمية بنرجعها لموقعهم.')"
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
  private readonly language = inject(LanguageService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly api = inject(ProjectsApiService);

  readonly showProjects = this.store.showProjects;
  readonly shots = GROUP_PROJECT_SHOTS;

  /** The catalogue is what the office publishes. A failed call leaves the page as it was. */
  readonly projects = signal<ProjectSummary[]>([]);

  readonly name = (project: ProjectSummary): string =>
    this.language.isArabic() ? project.nameAr : (project.nameEn ?? project.nameAr);

  readonly excerpt = (project: ProjectSummary): string =>
    (this.language.isArabic() ? project.excerptAr : (project.excerptEn ?? project.excerptAr)) ?? '';

  readonly place = (project: ProjectSummary): string =>
    (this.language.isArabic() ? project.locationNameAr : (project.locationNameEn ?? project.locationNameAr)) ?? '';

  readonly developer = (project: ProjectSummary): string =>
    (this.language.isArabic() ? project.developerNameAr : (project.developerNameEn ?? project.developerNameAr)) ?? '';

  readonly status = (project: ProjectSummary): string =>
    projectStatusLabel(project.status, this.i18n.t.bind(this.i18n));

  constructor() {
    this.api.list().subscribe({
      next: (projects) => this.projects.set(projects),
      error: () => this.projects.set([]),
    });
  }
}
