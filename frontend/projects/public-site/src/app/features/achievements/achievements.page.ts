import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService, LanguageService } from '@marseilia/content';
import { AchievementsApiService } from '@marseilia/data-access';
import { Achievement } from '@marseilia/models';
import { EmptyStateComponent, RevealDirective } from '@marseilia/ui';
import { PublicPageHeaderComponent } from '../../shared/public-page-header.component';
import { SeoService } from '../../shared/seo.service';

const KIND_LABELS: Record<string, string> = {
  project: 'مشروع',
  mall: 'مول',
  brand: 'علامة',
  other: 'غير مصنف',
};

@Component({
  selector: 'marseilia-achievements',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, RevealDirective, PublicPageHeaderComponent],
  templateUrl: './achievements.page.html',
})
export class AchievementsPage {
  readonly i18n = inject(I18nService);
  private readonly language = inject(LanguageService);
  private readonly api = inject(AchievementsApiService);
  private readonly seo = inject(SeoService);

  readonly items = signal<Achievement[]>([]);

  readonly name = (item: Achievement): string =>
    this.language.isArabic() ? item.nameAr : (item.nameEn ?? item.nameAr);

  readonly kind = (item: Achievement): string => {
    const label = KIND_LABELS[item.kind];
    return label ? this.i18n.t(label) : this.i18n.t(KIND_LABELS['other']);
  };

  constructor() {
    this.seo.set({
      title: this.i18n.t('مشروعات المجموعة المنجزة'),
      description: this.i18n.t(
        'المشروعات اللي المجموعة بتعرضها في قسم إنجازاتها، بأسمائها ووصفها زي ما هي منشورة عندهم.',
      ),
      canonicalPath: '/achievements',
    });
    this.api.list().subscribe({
      next: (items) => this.items.set(items),
      error: () => this.items.set([]),
    });
  }
}
