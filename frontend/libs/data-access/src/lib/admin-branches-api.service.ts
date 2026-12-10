import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { BranchAdminCreate, BranchAdminRow, BranchAdminUpdate } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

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
