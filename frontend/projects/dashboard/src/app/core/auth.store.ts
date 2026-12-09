import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, firstValueFrom, map, of, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthApiService } from '@marseilia/data-access';
import { AuthStatus, AuthUser } from '@marseilia/models';

/**
 * Session state lives in memory only. The access token is never written to localStorage:
 * an XSS on an internal tool should not hand over a long-lived credential. The refresh
 * token is an HttpOnly cookie the JavaScript cannot read.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthApiService);
  private readonly router = inject(Router);

  private readonly _user = signal<AuthUser | null>(null);
  private readonly _status = signal<AuthStatus>('unknown');
  private readonly _token = signal<string | null>(null);
  private inFlightRefresh: Observable<string> | null = null;

  readonly user = this._user.asReadonly();
  readonly status = this._status.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isAuthenticated = computed(() => this._status() === 'authenticated');
  readonly permissions = computed(() => new Set(this._user()?.permissions ?? []));

  can(code: string): boolean {
    return this.permissions().has(code);
  }

  /** Called once at app start: a valid refresh cookie means the session survives a reload. */
  async bootstrap(): Promise<void> {
    if (this._status() !== 'unknown') return;
    try {
      const token = await firstValueFrom(this.api.refresh());
      this._token.set(token.accessToken);
      const user = await firstValueFrom(this.api.me());
      this._user.set(user);
      this._status.set('authenticated');
    } catch {
      this._status.set('anonymous');
    }
  }

  async login(email: string, password: string): Promise<void> {
    const response = await firstValueFrom(this.api.login({ email, password }));
    this._token.set(response.accessToken);
    this._user.set(response.user);
    this._status.set('authenticated');
  }

  /**
   * Single flight: five 401s at once must produce one refresh. Five racing refreshes look
   * like token reuse to the API, and token reuse is a logout by design.
   */
  refresh(): Observable<string> {
    if (this.inFlightRefresh) return this.inFlightRefresh;
    this.inFlightRefresh = this.api.refresh().pipe(
      map((response) => response.accessToken),
      switchMap((accessToken) => {
        this._token.set(accessToken);
        return of(accessToken);
      }),
      catchError((error: unknown) => {
        this.clear();
        return throwError(() => error);
      }),
      finalize(() => {
        this.inFlightRefresh = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.inFlightRefresh;
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.api.logout());
    } catch {
      // A failed logout still logs out locally; the cookie expires on its own.
    }
    this.clear();
    await this.router.navigate(['/login']);
  }

  private clear(): void {
    this._token.set(null);
    this._user.set(null);
    this._status.set('anonymous');
  }
}
