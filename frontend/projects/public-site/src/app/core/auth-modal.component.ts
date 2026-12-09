import { ChangeDetectionStrategy, Component, HostListener, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18nService } from '@marseilia/content';
import { AccountService } from './account.service';

type Mode = 'login' | 'register';

/**
 * Login and register in one panel. The messages under the fields are the API's own Arabic
 * validation messages, so the form and the server never disagree about the wording.
 */
@Component({
  selector: 'marseilia-auth-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20 sm:pt-28" role="dialog" aria-modal="true" [attr.aria-label]="mode() === 'login' ? i18n.t('تسجيل الدخول') : i18n.t('حساب جديد')">
      <div class="modal-backdrop absolute inset-0 bg-brand-950/60 backdrop-blur-sm" (click)="close.emit()"></div>

      <div class="modal-panel relative w-full max-w-md rounded-lg bg-white p-5 shadow-xl ring-1 ring-line sm:p-6">
        <button type="button" class="btn-ghost absolute end-2 top-2 px-2" (click)="close.emit()" [attr.aria-label]="i18n.t('إغلاق')">
          <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
          </svg>
        </button>

        @if (account.isSignedIn()) {
          <h2 class="font-display text-xl font-bold text-ink-900">{{ i18n.t('أهلاً') }} {{ account.firstName() }}</h2>
          <p class="mt-1 text-sm text-ink-600">{{ i18n.t('إنت مسجل دخول بحسابك على الموقع.') }}</p>
          <div class="mt-5 flex flex-wrap gap-2">
            <a routerLink="/properties" class="btn-accent" (click)="close.emit()">{{ i18n.t('اتفرج على العقارات') }}</a>
            <button type="button" class="btn-secondary" (click)="signOut()">{{ i18n.t('خروج') }}</button>
          </div>
        } @else {
          <div class="mb-5 flex gap-1 rounded-sm bg-ink-50 p-1" role="tablist">
            <button
              type="button"
              role="tab"
              class="flex-1 rounded-sm px-3 py-2 text-sm font-medium transition-colors"
              [class.bg-white]="mode() === 'login'"
              [class.text-ink-900]="mode() === 'login'"
              [class.text-ink-600]="mode() !== 'login'"
              [attr.aria-selected]="mode() === 'login'"
              (click)="setMode('login')"
            >
              {{ i18n.t('تسجيل الدخول') }}
            </button>
            <button
              type="button"
              role="tab"
              class="flex-1 rounded-sm px-3 py-2 text-sm font-medium transition-colors"
              [class.bg-white]="mode() === 'register'"
              [class.text-ink-900]="mode() === 'register'"
              [class.text-ink-600]="mode() !== 'register'"
              [attr.aria-selected]="mode() === 'register'"
              (click)="setMode('register')"
            >
              {{ i18n.t('حساب جديد') }}
            </button>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()" class="flex flex-col gap-3" novalidate>
            @if (mode() === 'register') {
              <label class="text-sm text-ink-700">
                {{ i18n.t('الاسم بالكامل') }}
                <input formControlName="fullName" class="field mt-1" autocomplete="name" />
                @if (fieldError('fullName')) { <span class="mt-1 block text-xs text-red-700">{{ fieldError('fullName') }}</span> }
              </label>
            }

            <label class="text-sm text-ink-700">
              {{ i18n.t('الإيميل') }}
              <input formControlName="email" type="email" dir="ltr" class="field mt-1" autocomplete="email" />
              @if (fieldError('email')) { <span class="mt-1 block text-xs text-red-700">{{ fieldError('email') }}</span> }
            </label>

            @if (mode() === 'register') {
              <label class="text-sm text-ink-700">
                {{ i18n.t('الموبايل') }}
                <input formControlName="phone" type="tel" dir="ltr" inputmode="tel" class="field mt-1" autocomplete="tel" placeholder="01xxxxxxxxx" />
                @if (fieldError('phone')) { <span class="mt-1 block text-xs text-red-700">{{ fieldError('phone') }}</span> }
              </label>
            }

            <label class="text-sm text-ink-700">
              {{ i18n.t('كلمة السر') }}
              <input formControlName="password" type="password" dir="ltr" class="field mt-1" [attr.autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" />
              @if (fieldError('password')) { <span class="mt-1 block text-xs text-red-700">{{ fieldError('password') }}</span> }
            </label>

            @if (generalError()) {
              <p class="rounded-sm bg-red-50 px-3 py-2 text-sm text-red-800">{{ generalError() }}</p>
            }

            <button type="submit" class="btn-accent mt-1" [disabled]="account.busy()">
              {{ account.busy() ? i18n.t('لحظة...') : mode() === 'login' ? i18n.t('دخول') : i18n.t('اعمل حساب') }}
            </button>
          </form>
        }
      </div>
    </div>
  `,
})
export class AuthModalComponent {
  readonly i18n = inject(I18nService);

  readonly close = output<void>();
  readonly account = inject(AccountService);
  private readonly fb = inject(FormBuilder);

  readonly mode = signal<Mode>('login');
  readonly fieldErrors = signal<Record<string, string[]>>({});
  readonly generalError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    fullName: [''],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  setMode(mode: Mode): void {
    this.mode.set(mode);
    this.fieldErrors.set({});
    this.generalError.set(null);
    if (mode === 'register') {
      this.form.controls.fullName.setValidators([Validators.required, Validators.minLength(3)]);
      this.form.controls.phone.setValidators([Validators.required, Validators.pattern(/^(\+?20|0)?1[0125][0-9]{8}$/)]);
    } else {
      this.form.controls.fullName.clearValidators();
      this.form.controls.phone.clearValidators();
    }
    this.form.controls.fullName.updateValueAndValidity();
    this.form.controls.phone.updateValueAndValidity();
  }

  fieldError(name: string): string | null {
    return this.fieldErrors()[name]?.[0] ?? null;
  }

  async submit(): Promise<void> {
    this.fieldErrors.set({});
    this.generalError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.generalError.set(this.i18n.t('راجع الحقول اللي تحت'));
      return;
    }

    const value = this.form.getRawValue();
    try {
      if (this.mode() === 'login') {
        await this.account.login({ email: value.email, password: value.password });
      } else {
        await this.account.register({
          fullName: value.fullName,
          email: value.email,
          phone: value.phone,
          password: value.password,
        });
      }
      this.close.emit();
    } catch (error) {
      const failure = error as { message?: string; detail?: string; fieldErrors?: Record<string, string[]> };
      const fields = failure?.fieldErrors ?? {};
      this.fieldErrors.set(fields);
      this.generalError.set(Object.keys(fields).length ? null : failure?.message ?? failure?.detail ?? this.i18n.t('حصل خطأ، جرّب تاني'));
    }
  }

  async signOut(): Promise<void> {
    await this.account.logout();
    this.close.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close.emit();
  }
}
