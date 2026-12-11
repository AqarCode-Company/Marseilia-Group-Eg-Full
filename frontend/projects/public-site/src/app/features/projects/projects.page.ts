import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteBootstrapStore, I18nService } from '@marseilia/content';
import { ProjectsApiService } from '@marseilia/data-access';
import { ProjectSummary } from '@marseilia/models';
import { EmptyStateComponent, IconComponent, RevealDirective } from '@marseilia/ui';
import { GROUP_PROJECT_SHOTS } from '../../shared/group-projects';
import { projectStatusLabel } from '../../shared/project-status';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';

@Component({
  selector: 'marseilia-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, RevealDirective, IconComponent, PublicPageHeaderComponent],
  templateUrl: './projects.page.html',
})
export class ProjectsPage {
  readonly i18n = inject(I18nService);
  private readonly store = inject(SiteBootstrapStore);
  private readonly api = inject(ProjectsApiService);

  readonly showProjects = this.store.showProjects;
  readonly shots = GROUP_PROJECT_SHOTS;
  readonly projects = signal<ProjectSummary[]>([]);

  readonly name = (project: ProjectSummary): string => this.i18n.pick(project.nameAr, project.nameEn);

  readonly excerpt = (project: ProjectSummary): string => this.i18n.pick(project.excerptAr, project.excerptEn);

  readonly place = (project: ProjectSummary): string =>
    this.i18n.pick(project.locationNameAr, project.locationNameEn);

  readonly developer = (project: ProjectSummary): string =>
    this.i18n.pick(project.developerNameAr, project.developerNameEn);

  readonly status = (project: ProjectSummary): string =>
    projectStatusLabel(project.status, this.i18n.t.bind(this.i18n));

  constructor() {
    this.api.list().subscribe({
      next: (projects) => this.projects.set(projects),
      error: () => this.projects.set([]),
    });
  }
}
