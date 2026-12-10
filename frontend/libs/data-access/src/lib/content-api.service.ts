import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { ContentBlockCreate, ContentBlockRow, ContentBlockUpdate } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

@Injectable({ providedIn: 'root' })
export class ContentApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(key?: string | null): Observable<ContentBlockRow[]> {
    const url = key
      ? `${this.base}/admin/content-blocks?key=${encodeURIComponent(key)}`
      : `${this.base}/admin/content-blocks`;
    return this.http.get<ContentBlockRow[]>(url).pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  create(block: ContentBlockCreate): Observable<ContentBlockRow> {
    return this.http
      .post<ContentBlockRow>(`${this.base}/admin/content-blocks`, block)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  update(block: ContentBlockUpdate): Observable<ContentBlockRow> {
    return this.http
      .put<ContentBlockRow>(`${this.base}/admin/content-blocks/${block.id}`, block)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  remove(id: number): Observable<void> {
    return this.http
      .delete<void>(`${this.base}/admin/content-blocks/${id}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
