import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

/** A location or a developer as the editor's pickers need it. */
export interface NamedOption {
  id: number;
  nameAr: string;
  nameEn: string | null;
}

/**
 * One project as /api/v1/admin/projects answers it: the row plus the two names it points at, so
 * the editor shows a place rather than a foreign key. No media, on purpose: what may be shown of
 * the group's projects is not settled.
 */
export interface ProjectAdminRow {
  id: number;
  slug: string;
  nameAr: string;
  nameEn: string | null;
  descriptionAr: string | null;
  descriptionEn: string | null;
  locationId: number | null;
  locationNameAr: string | null;
  locationNameEn: string | null;
  developerId: number | null;
  developerNameAr: string | null;
  developerNameEn: string | null;
  deliveryDate: string | null;
  status: string;
  verificationStatus: string;
  isPublished: boolean;
}

export interface ProjectAdminCreate {
  slug: string;
  nameAr: string;
  nameEn: string | null;
  descriptionAr: string | null;
  descriptionEn: string | null;
  locationId: number | null;
  developerId: number | null;
  deliveryDate: string | null;
  status: string;
  verificationStatus: string;
}

export interface ProjectAdminUpdate extends Omit<ProjectAdminCreate, 'slug'> {
  id: number;
}

export interface ProjectOptions {
  locations: NamedOption[];
  developers: NamedOption[];
}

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
