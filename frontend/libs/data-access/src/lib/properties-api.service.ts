import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { PagedResult, PropertyDetail, PropertyFilters, PropertySummary } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';
import { toHttpParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class PropertiesApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  search(filters: PropertyFilters): Observable<PagedResult<PropertySummary>> {
    return this.http
      .get<PagedResult<PropertySummary>>(`${this.base}/public/properties`, {
        params: toHttpParams({ ...filters }),
      })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  bySlugOrReference(slugOrReference: string): Observable<PropertyDetail> {
    return this.http
      .get<PropertyDetail>(`${this.base}/public/properties/${encodeURIComponent(slugOrReference)}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  priceHistory(reference: string): Observable<{ changedAt: string; oldPrice: number | null; newPrice: number | null }[]> {
    return this.http
      .get<{ changedAt: string; oldPrice: number | null; newPrice: number | null }[]>(
        `${this.base}/public/properties/${encodeURIComponent(reference)}/price-history`,
      )
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** Dashboard: create a listing. The API is the only place that validates. */
  create(payload: Record<string, unknown>): Observable<{ id: number; referenceCode: string; slug: string }> {
    return this.http
      .post<{ id: number; referenceCode: string; slug: string }>(`${this.base}/admin/properties`, payload)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  changeStatus(id: number, status: string, rowVersion: string): Observable<void> {
    return this.http
      .patch<void>(`${this.base}/admin/properties/${id}/status`, { status, rowVersion })
      .pipe(
        map(() => undefined),
        catchError((e) => throwError(() => mapHttpError(e))),
      );
  }
}
