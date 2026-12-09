import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

export interface SettingRow {
  settingKey: string;
  groupName: string;
  valueText: string | null;
  valueType: string;
  isPublic: boolean;
  verificationStatus: string;
  descriptionAr: string | null;
}

@Injectable({ providedIn: 'root' })
export class SettingsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(): Observable<SettingRow[]> {
    return this.http
      .get<SettingRow[]>(`${this.base}/admin/settings`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  update(rows: { settingKey: string; valueText: string | null; verificationStatus: string }[]): Observable<void> {
    return this.http
      .put<void>(`${this.base}/admin/settings`, { settings: rows })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
