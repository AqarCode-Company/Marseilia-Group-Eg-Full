import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';
import { FEATURED_PROJECTS } from '../home.data';

@Component({
  selector: 'marseilia-home-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './home-projects.section.html',
})
export class HomeProjectsSection {
  readonly i18n = inject(I18nService);
  readonly featuredProjects = FEATURED_PROJECTS;
  readonly projectIndex = signal(0);
  readonly activeProject = computed(() => this.featuredProjects[this.projectIndex()] ?? this.featuredProjects[0]);

  nextProject(): void {
    this.projectIndex.update((i) => (i + 1) % this.featuredProjects.length);
  }

  prevProject(): void {
    this.projectIndex.update((i) => (i - 1 + this.featuredProjects.length) % this.featuredProjects.length);
  }
}
