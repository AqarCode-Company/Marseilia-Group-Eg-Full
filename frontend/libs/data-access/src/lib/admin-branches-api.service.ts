import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

/**
 * One office as /api/v1/admin/branches answers it: the public fields plus the two things only the
 * dashboard shows, where the row came from and when it was last checked. The slug is the public
 * address and is chosen once, so it never appears in the update payload.
 */
export interface BranchAdminRow {
  id: number;
  slug: string;
  kind: string;
  nameAr: string;
  nameEn: string | null;
  addressAr: string | null;
  addressEn: string | null;
  phone: string | null;
  phoneAlt: string | null;
  phoneAlt2: string | null;
  fax: string | null;
  mobile: string | null;
  latitude: number | null;
  longitude: number | null;
  sourceUrl: string | null;
  lastVerifiedAtUtc: string | null;
  verificationStatus: string;
  isPublished: boolean;
  sortOrder: number;
}

export interface BranchAdminCreate {
  slug: string;
  kind: string;
  nameAr: string;
  nameEn: string | null;
  addressAr: string | null;
  addressEn: string | null;
  phone: string | null;
  phoneAlt: string | null;
  phoneAlt2: string | null;
  fax: string | null;
  mobile: string | null;
  latitude: number | null;
  longitude: number | null;
  sourceUrl: string | null;
  verificationStatus: string;
  sortOrder: number;
}

export interface BranchAdminUpdate extends Omit<BranchAdminCreate, 'slug'> {
  id: number;
}

@Injectable({ providedIn: 'root' })
export class AdminBranchesApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(): Observable<BranchAdminRow[]> {
    return this.http
      .get<BranchAdminRow[]>(`${this.base}/admin/branches`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  create(branch: BranchAdminCreate): Observable<BranchAdminRow> {
    return this.http
      .post<BranchAdminRow>(`${this.base}/admin/branches`, branch)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  update(branch: BranchAdminUpdate): Observable<BranchAdminRow> {
    return this.http
      .put<BranchAdminRow>(`${this.base}/admin/branches/${branch.id}`, branch)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** Publishing refuses an unverified office; withdrawing never does. */
  setPublished(id: number, published: boolean): Observable<BranchAdminRow> {
    return this.http
      .post<BranchAdminRow>(`${this.base}/admin/branches/${id}/published`, { id, published })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
