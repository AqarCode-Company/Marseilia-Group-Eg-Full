import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { AuthUser, LoginRequest, LoginResponse, RegisterRequest } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.base}/auth/login`, credentials)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** A visitor creating their own account. The API decides the role; the form never sends one. */
  register(request: RegisterRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.base}/auth/register`, request)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** The refresh token rides in an HttpOnly cookie; the browser sends it, we never see it. */
  refresh(): Observable<{ accessToken: string; expiresIn: number }> {
    return this.http
      .post<{ accessToken: string; expiresIn: number }>(`${this.base}/auth/refresh`, {})
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.base}/auth/logout`, {}).pipe(
      map(() => undefined),
      catchError((e) => throwError(() => mapHttpError(e))),
    );
  }

  me(): Observable<AuthUser> {
    return this.http
      .get<AuthUser>(`${this.base}/auth/me`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
