import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthStore } from '../../core/auth.store';

@Component({
  selector: 'marseilia-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <main class="grid min-h-dvh place-items-center bg-brand-950 p-4">
      <div class="w-full max-w-sm space-y-5 rounded-3xl border border-white/10 bg-brand-900 p-7 text-white shadow-2xl">
        <div class="flex items-center gap-3">
          <span
            class="grid size-10 place-items-center rounded-xl border border-accent-500/40 bg-brand-950 font-display text-sm font-bold text-accent-400"
            >M</span
          >
          <div>
            <h1 class="font-display text-xl font-bold text-white">دخول اللوحة</h1>
            <p class="text-xs text-white/65">للموظفين فقط. البيانات مسجلة في سجل التغييرات.</p>
          </div>
        </div>

        <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-white/85" for="email">البريد الإلكتروني</label>
            <input id="email" class="field-dark" type="email" formControlName="email" autocomplete="username" dir="ltr" />
          </div>
          <div>
            <label class="mb-1.5 block text-sm font-medium text-white/85" for="password">كلمة المرور</label>
            <input
              id="password"
              class="field-dark"
              type="password"
              formControlName="password"
              autocomplete="current-password"
              dir="ltr"
            />
          </div>

          @if (failure()) {
            <p class="rounded-xl bg-danger-50 px-3 py-2 text-sm text-danger-700">{{ failure() }}</p>
          }

          <button type="submit" class="btn-accent w-full rounded-full" [disabled]="busy()">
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
