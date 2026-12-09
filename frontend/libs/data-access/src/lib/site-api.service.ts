import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { ReferenceData, SiteBootstrap } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

@Injectable({ providedIn: 'root' })
export class SiteApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  bootstrap(lang?: string): Observable<SiteBootstrap> {
    const query = lang && lang !== 'ar' ? `?lang=${encodeURIComponent(lang)}` : '';
    return this.http
      .get<SiteBootstrap>(`${this.base}/public/site${query}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  referenceData(): Observable<ReferenceData> {
    return this.http
      .get<ReferenceData>(`${this.base}/public/reference-data`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
