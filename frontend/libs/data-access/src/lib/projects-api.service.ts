import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { ProjectDetail, ProjectSummary } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

/** The office's published project catalogue. Unpublished projects are not reachable here. */
@Injectable({ providedIn: 'root' })
export class ProjectsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(): Observable<ProjectSummary[]> {
    return this.http
      .get<ProjectSummary[]>(`${this.base}/public/projects`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  bySlug(slug: string): Observable<ProjectDetail> {
    return this.http
      .get<ProjectDetail>(`${this.base}/public/projects/${encodeURIComponent(slug)}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
