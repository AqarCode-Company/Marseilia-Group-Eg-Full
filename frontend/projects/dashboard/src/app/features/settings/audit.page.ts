import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'marseilia-audit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-4">
      <h1 class="font-display text-2xl font-bold text-ink-900">سجل التغييرات</h1>
      <div class="card p-6 text-sm text-ink-600">
        كل تعديل بيتسجل بالكيان والحقل والقيمة القديمة والجديدة ومين عملها. السجل مش بيتعدل ولا بيتمسح.
      </div>
    </section>
  `,
})
export class AuditPage {}
