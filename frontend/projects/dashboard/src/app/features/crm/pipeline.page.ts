import { ChangeDetectionStrategy, Component } from '@angular/core';
import { STAGE_LABELS } from '@marseilia/models';

@Component({
  selector: 'marseilia-pipeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-4">
      <h1 class="font-display text-2xl font-bold text-ink-900">خط سير الطلبات</h1>
      <div class="grid gap-3 overflow-x-auto sm:grid-cols-3 lg:grid-cols-6">
        @for (stage of stages; track stage.key) {
          <div class="card min-w-40 p-3">
            <p class="mb-2 text-sm font-semibold text-ink-900">{{ stage.label }}</p>
            <p class="text-xs text-ink-500">مفيش بطاقات لحد ما النقطة تتعمل.</p>
          </div>
        }
      </div>
      <p class="text-xs text-ink-500">
        السحب بين الأعمدة بيتسجل كنشاط على العميل، عشان التقارير تعرف الوقت اللي قعد في كل مرحلة.
      </p>
    </section>
  `,
})
export class PipelinePage {
  readonly stages = (Object.keys(STAGE_LABELS) as (keyof typeof STAGE_LABELS)[]).map((key) => ({
    key,
    label: STAGE_LABELS[key],
  }));
}
