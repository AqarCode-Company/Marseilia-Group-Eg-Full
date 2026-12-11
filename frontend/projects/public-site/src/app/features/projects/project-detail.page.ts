import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';
import { ProjectsApiService } from '@marseilia/data-access';
import { ProjectDetail } from '@marseilia/models';
import { projectStatusLabel } from '../../shared/project-status';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { SeoService } from '../../shared/seo.service';

@Component({
  selector: 'marseilia-project-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PublicPageHeaderComponent],
  templateUrl: './project-detail.page.html',
})
export class ProjectDetailPage {
  readonly i18n = inject(I18nService);
  private readonly api = inject(ProjectsApiService);
  private readonly seo = inject(SeoService);
  private readonly route = inject(ActivatedRoute);

  readonly project = signal<ProjectDetail | null>(null);
  readonly missing = signal(false);

  readonly name = computed(() => {
    const p = this.project();
    return p ? this.i18n.pick(p.nameAr, p.nameEn) : '';
  });

  readonly place = computed(() => {
    const p = this.project();
    return p ? this.i18n.pick(p.locationNameAr, p.locationNameEn) : '';
  });

  readonly developer = computed(() => {
    const p = this.project();
    return p ? this.i18n.pick(p.developerNameAr, p.developerNameEn) : '';
  });

  readonly description = computed(() => {
    const p = this.project();
    return p ? this.i18n.pick(p.descriptionAr, p.descriptionEn) : '';
  });

  readonly statusLabel = computed(() => projectStatusLabel(this.project()?.status, this.i18n.t.bind(this.i18n)));

  readonly delivery = computed(() => {
    const value = this.project()?.deliveryDate;
    if (!value) return '';
    const [year, month] = value.split('-');
    return year && month ? `${year}/${month}` : year ?? '';
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const slug = params.get('slug') ?? '';
      if (!slug) {
        this.missing.set(true);
        return;
      }
      this.load(slug);
    });
  }

  private load(slug: string): void {
    this.missing.set(false);
    this.api
      .bySlug(slug)
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (project) => {
          this.project.set(project);
          this.seo.set({
            title: this.i18n.pick(project.nameAr, project.nameEn),
            description:
              this.i18n.pick(project.descriptionAr, project.descriptionEn).slice(0, 155) ||
              `${this.i18n.pick(project.nameAr, project.nameEn)}${project.locationNameAr ? ' - ' + this.i18n.pick(project.locationNameAr, project.locationNameEn) : ''}`,
            canonicalPath: `/projects/${project.slug}`,
          });
        },
        error: () => {
          this.project.set(null);
          this.missing.set(true);
        },
      });
  }
}
