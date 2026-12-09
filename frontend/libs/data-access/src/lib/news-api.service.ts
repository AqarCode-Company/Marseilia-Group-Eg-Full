import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { NewsDetail, NewsSummary } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

/** The published news archive. A story that was not published is not reachable here. */
@Injectable({ providedIn: 'root' })
export class NewsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(take = 50): Observable<NewsSummary[]> {
    return this.http
      .get<NewsSummary[]>(`${this.base}/public/news?take=${take}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  bySlug(slug: string): Observable<NewsDetail> {
    return this.http
      .get<NewsDetail>(`${this.base}/public/news/${encodeURIComponent(slug)}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
