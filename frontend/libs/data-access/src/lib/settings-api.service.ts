import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { SettingRow, SettingUpdate } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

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
