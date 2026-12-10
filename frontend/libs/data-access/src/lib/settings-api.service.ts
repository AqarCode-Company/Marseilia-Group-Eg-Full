import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

/**
 * The shape the API actually returns: GET/PUT /admin/settings answer with
 * `SettingResponse(Key, GroupName, Value, ValueType, IsPublic, VerificationStatus, DescriptionAr)`.
 * The field names here used to be `settingKey`/`valueText`, which never matched, so the
 * settings screen rendered empty rows and saved nothing.
 */
export interface SettingRow {
  key: string;
  groupName: string;
  value: string | null;
  valueType: string;
  isPublic: boolean;
  verificationStatus: string;
  descriptionAr: string | null;
  locale: string;
}

export interface SettingUpdate {
  key: string;
  locale?: string;
  value: string | null;
  verificationStatus: string;
}

@Injectable({ providedIn: 'root' })
export class SettingsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(group?: string | null): Observable<SettingRow[]> {
    const url = group ? `${this.base}/admin/settings?group=${encodeURIComponent(group)}` : `${this.base}/admin/settings`;
    return this.http.get<SettingRow[]>(url).pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  update(items: SettingUpdate[]): Observable<SettingRow[]> {
    return this.http
      .put<SettingRow[]>(`${this.base}/admin/settings`, { items })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
