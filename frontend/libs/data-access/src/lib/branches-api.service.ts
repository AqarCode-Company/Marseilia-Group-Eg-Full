import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

/**
 * One office from /api/v1/public/branches. These are the group's published offices, not the
 * office this site belongs to: that one is described by the site's own contact settings, and the
 * two are kept apart so a corporate switchboard can never overwrite the number a customer calls.
 *
 * Anything the group does not publish is null, including Jeddah's street address and telephone.
 */
export interface BranchRow {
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
  verificationStatus: string;
  sortOrder: number;
}

@Injectable({ providedIn: 'root' })
export class BranchesApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(): Observable<BranchRow[]> {
    return this.http
      .get<BranchRow[]>(`${this.base}/public/branches`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
