import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { Achievement } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

/** The published achievements, in the office's own order. */
@Injectable({ providedIn: 'root' })
export class AchievementsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(): Observable<Achievement[]> {
    return this.http
      .get<Achievement[]>(`${this.base}/public/achievements`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
