import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import {
  ProjectAdminCreate,
  ProjectAdminRow,
  ProjectAdminUpdate,
  ProjectOptions,
} from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

@Injectable({ providedIn: 'root' })
export class AdminProjectsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(): Observable<ProjectAdminRow[]> {
    return this.http
      .get<ProjectAdminRow[]>(`${this.base}/admin/projects`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** All projects available to an achievement link picker, including unpublished rows. */
  allForAchievements(): Observable<ProjectAdminRow[]> {
    return this.list();
  }

  options(): Observable<ProjectOptions> {
    return this.http
      .get<ProjectOptions>(`${this.base}/admin/projects/options`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  create(project: ProjectAdminCreate): Observable<ProjectAdminRow> {
    return this.http
      .post<ProjectAdminRow>(`${this.base}/admin/projects`, project)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  update(project: ProjectAdminUpdate): Observable<ProjectAdminRow> {
    return this.http
      .put<ProjectAdminRow>(`${this.base}/admin/projects/${project.id}`, project)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** Publishing refuses an unverified project; withdrawing never does. */
  setPublished(id: number, published: boolean): Observable<ProjectAdminRow> {
    return this.http
      .post<ProjectAdminRow>(`${this.base}/admin/projects/${id}/published`, { id, published })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
