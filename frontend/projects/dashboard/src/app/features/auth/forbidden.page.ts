import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'marseilia-forbidden',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="card mx-auto max-w-md space-y-3 p-8 text-center">
      <h1 class="font-display text-xl font-bold text-ink-900">مالكش صلاحية</h1>
      <p class="text-sm text-ink-600">الحساب ده مش مسموح له بالشاشة دي. لو محتاجها، اطلبها من المالك.</p>
      <a routerLink="/today" class="btn-primary">ارجع لمتابعة اليوم</a>
    </section>
  `,
})
export class ForbiddenPage {}
