import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'marseilia-roles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-4">
      <h1 class="font-display text-2xl font-bold text-ink-900">الأدوار والصلاحيات</h1>
      <div class="card p-6 text-sm text-ink-600">
        أربعة أدوار مبدئية: المالك، مدير المكتب، وسيط، ومساعد إدخال. الصلاحيات مربوطة بالسياسات في الـAPI،
        والشاشة دي بتعدّل الربط مش الكود.
      </div>
    </section>
  `,
})
export class RolesPage {}
