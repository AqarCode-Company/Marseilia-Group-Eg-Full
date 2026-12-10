import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService, LanguageService } from '@marseilia/content';
import { AchievementsApiService } from '@marseilia/data-access';
import { Achievement } from '@marseilia/models';
import { EmptyStateComponent, RevealDirective } from '@marseilia/ui';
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
  imports: [RouterLink, EmptyStateComponent, RevealDirective],
  template: `
    <section class="border-b border-ink-200 bg-ink-0">
      <div class="container-page section-tight">
        <p class="eyebrow">{{ i18n.t('إنجازاتنا') }}</p>
        <h1 class="mt-3 font-display text-3xl font-bold text-ink-900 sm:text-4xl">{{ i18n.t('مشروعات المجموعة المنجزة') }}</h1>
        <p class="mt-4 max-w-prose text-ink-600">
          {{ i18n.t('المشروعات اللي المجموعة بتعرضها في قسم إنجازاتها، بأسمائها ووصفها زي ما هي منشورة عندهم، ومن غير صور لحد ما ناخد إذن استخدام العلامات.') }}
        </p>
      </div>
    </section>

    <section appReveal class="section">
      <div class="container-page">
        @if (items().length) {
          <ul class="grid grid-gap sm:grid-cols-2 lg:grid-cols-3" role="list">
            @for (item of items(); track item.slug; let i = $index) {
              <li appReveal [appReveal]="i" class="card flex flex-col gap-2 p-5">
                <span class="w-fit rounded-full bg-brand-tint-soft px-3 py-1 text-xs font-semibold text-brand-800">
                  {{ kind(item) }}
                </span>
                <h2 class="font-display text-lg font-bold text-ink-900">{{ name(item) }}</h2>
                @if (item.locationLineAr) {
                  <p class="text-sm text-ink-600">{{ item.locationLineAr }}</p>
                }
                @if (item.descriptionAr) {
                  <p class="text-sm text-ink-600">{{ item.descriptionAr }}</p>
                }
                @if (item.sourceUrl) {
                  <a
                    [href]="item.sourceUrl"
                    rel="noopener"
                    target="_blank"
                    class="mt-auto pt-2 text-sm font-semibold text-brand-700 hover:underline"
                  >
                    {{ i18n.t('على موقع المجموعة') }}
                  </a>
                }
              </li>
            }
          </ul>
        } @else {
          <marseilia-empty-state
            [title]="i18n.t('القائمة لسه بتتجمّع')"
            [message]="i18n.t('بنراجع بنود قسم الإنجازات على موقع المجموعة بند بند، وهننشرها هنا بأسمائها ومصدرها.')"
          >
            <a routerLink="/group" class="btn-primary">{{ i18n.t('صفحة المجموعة') }}</a>
          </marseilia-empty-state>
        }
      </div>
    </section>
  `,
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
