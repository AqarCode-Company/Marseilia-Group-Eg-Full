import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

/**
 * One row per block key and language, as /api/v1/admin/content-blocks answers it. The Arabic row
 * is the source; an English row may be empty and the public site then falls back to Arabic. Key
 * and language are immutable once the row exists.
 */
export interface ContentBlockRow {
  id: number;
  key: string;
  locale: string;
  title: string | null;
  bodyHtml: string | null;
  isPublished: boolean;
  verificationStatus: string;
  updatedAtUtc: string;
}

export interface ContentBlockCreate {
  key: string;
  locale: string;
  title: string | null;
  bodyHtml: string | null;
  isPublished: boolean;
  verificationStatus: string;
}

export interface ContentBlockUpdate extends ContentBlockCreate {
  id: number;
}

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
