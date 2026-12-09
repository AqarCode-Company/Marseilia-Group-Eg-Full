import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthApiService } from '@marseilia/data-access';
import { AuthUser, LoginRequest, RegisterRequest } from '@marseilia/models';

/**
 * The visitor's own session on the public site. The access token is held in memory only and the
 * refresh token stays in the HttpOnly cookie the API sets, so a reload is recovered with one
 * refresh call rather than from storage.
 */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly api = inject(AuthApiService);
  private readonly _user = signal<AuthUser | null>(null);
  private readonly _busy = signal(false);

  readonly user = this._user.asReadonly();
  readonly busy = this._busy.asReadonly();
  readonly isSignedIn = computed(() => this._user() !== null);
  readonly firstName = computed(() => this._user()?.fullName.trim().split(/\s+/)[0] ?? null);

  async login(request: LoginRequest): Promise<void> {
    this._busy.set(true);
    try {
      const response = await firstValueFrom(this.api.login(request));
      this._user.set(response.user);
    } finally {
      this._busy.set(false);
    }
  }

  async register(request: RegisterRequest): Promise<void> {
    this._busy.set(true);
    try {
      const response = await firstValueFrom(this.api.register(request));
      this._user.set(response.user);
    } finally {
      this._busy.set(false);
    }
  }

  async restore(): Promise<void> {
    if (this._user()) return;
    try {
      await firstValueFrom(this.api.refresh());
      this._user.set(await firstValueFrom(this.api.me()));
    } catch {
      this._user.set(null);
    }
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.api.logout());
    } catch {
      // The cookie may already be gone; the local state is what matters.
    }
    this._user.set(null);
  }
}
