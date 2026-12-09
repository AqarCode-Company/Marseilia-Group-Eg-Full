import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'marseilia-users',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-4">
      <h1 class="font-display text-2xl font-bold text-ink-900">المستخدمين</h1>
      <div class="card p-6 text-sm text-ink-600">
        إنشاء مستخدم، تعيين دور، وتصفير كلمة المرور. كل ده بيتسجل في سجل التغييرات بمين عملها وامتى.
      </div>
    </section>
  `,
})
export class UsersPage {}
