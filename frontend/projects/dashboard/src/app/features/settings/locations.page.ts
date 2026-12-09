import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'marseilia-locations',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-4">
      <h1 class="font-display text-2xl font-bold text-ink-900">المناطق</h1>
      <div class="card p-6 text-sm text-ink-600">
        مدينة ← حي ← شارع. الشارع هو اللي بيظهر على الموقع، والعقار بيرتبط بأدق مستوى متاح.
      </div>
    </section>
  `,
})
export class LocationsPage {}
