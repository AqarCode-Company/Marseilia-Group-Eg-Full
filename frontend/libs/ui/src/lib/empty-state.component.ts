import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'marseilia-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <h2 class="text-lg font-semibold text-ink-900">{{ title() }}</h2>
      <p class="max-w-prose text-sm text-ink-600">{{ message() }}</p>
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input('لا توجد نتائج');
  readonly message = input('جرّب تغيير الفلاتر أو تواصل معنا وهنساعدك تلاقي اللي بتدور عليه.');
}
