import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18nService } from '@marseilia/content';

@Component({
  selector: 'marseilia-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card overflow-hidden">
      <div class="brand-pattern-light flex flex-col items-center gap-3 px-6 py-14 text-center">
        <span class="h-px w-12 bg-accent-500" aria-hidden="true"></span>
        <h2 class="font-display text-xl font-bold text-brand-900">{{ i18n.t(title()) }}</h2>
        <p class="max-w-prose text-sm text-ink-700">{{ i18n.t(message()) }}</p>
        <ng-content />
      </div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly i18n = inject(I18nService);

  readonly title = input('لا توجد نتائج');
  readonly message = input('جرّب تغيير الفلاتر أو تواصل معنا وهنساعدك تلاقي اللي بتدور عليه.');
}
