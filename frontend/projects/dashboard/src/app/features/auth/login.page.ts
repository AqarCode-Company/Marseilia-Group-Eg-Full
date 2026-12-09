import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthStore } from '../../core/auth.store';

@Component({
  selector: 'marseilia-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <main class="grid min-h-dvh place-items-center bg-ink-50 p-4">
      <div class="card w-full max-w-sm space-y-5 p-6">
        <div class="space-y-1">
          <h1 class="font-display text-xl font-bold text-ink-900">دخول اللوحة</h1>
          <p class="text-sm text-ink-600">للموظفين فقط. البيانات كلها مسجلة في سجل التغييرات.</p>
        </div>

        <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div>
            <label class="label" for="email">البريد الإلكتروني</label>
            <input id="email" class="field" type="email" formControlName="email" autocomplete="username" dir="ltr" />
          </div>
          <div>
            <label class="label" for="password">كلمة المرور</label>
            <input
              id="password"
              class="field"
              type="password"
              formControlName="password"
              autocomplete="current-password"
              dir="ltr"
            />
          </div>

          @if (failure()) {
            <p class="rounded-sm bg-danger-50 px-3 py-2 text-sm text-danger-700">{{ failure() }}</p>
          }

          <button type="submit" class="btn-primary w-full" [disabled]="busy()">
            {{ busy() ? 'بندخل...' : 'دخول' }}
          </button>
        </form>
      </div>
    </main>
  `,
})
export class LoginPage {
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly busy = signal(false);
  readonly failure = signal<string | null>(null);
  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    const { email, password } = this.form.getRawValue();
    this.store
      .login(email, password)
      .then(() => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/today';
        void this.router.navigateByUrl(returnUrl);
      })
      .catch((error: { message?: string }) => {
        this.busy.set(false);
        this.failure.set(error.message ?? 'بيانات الدخول غير صحيحة.');
      });
  }
}
