import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import {
  AdminPropertyListItem,
  AdminNewsDetail,
  AdminAchievement,
  SaveAchievementPayload,
  AdminNewsListItem,
  SaveNewsPayload,
  AgentOption,
  AmenityOption,
  ChangeStagePayload,
  CreateLeadPayload,
  CreateTaskPayload,
  LogActivityPayload,
  ScheduleViewingPayload,
  FollowUpItem,
  InquiryListItem,
  LeadDetail,
  LeadListItem,
  PagedResult,
  PropertyMediaItem,
  PriceChangeItem,
  ReportsResponse,
  ChangePropertyStatusPayload,
} from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';
import { toHttpParams } from './http-params';

/** Every dashboard call in one service: the admin API is one surface, not five. */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  listProperties(filters: Record<string, unknown>): Observable<PagedResult<AdminPropertyListItem>> {
    return this.http
      .get<PagedResult<AdminPropertyListItem>>(`${this.base}/admin/properties`, {
        params: toHttpParams(filters),
      })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  getProperty(id: number): Observable<AdminPropertyListItem> {
    return this.http
      .get<AdminPropertyListItem>(`${this.base}/admin/properties/${id}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /**
   * The amenities a listing can carry, by code. The public reference data carries amenity labels
   * only, and a form cannot send a label back to an endpoint that expects a code.
   */
  amenityOptions(): Observable<AmenityOption[]> {
    return this.http.get<AmenityOption[]>(`${this.base}/admin/properties/amenities`);
  }

  createProperty(payload: Record<string, unknown>): Observable<AdminPropertyListItem> {
    return this.http
      .post<AdminPropertyListItem>(`${this.base}/admin/properties`, payload)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** PUT: saves an existing listing. The row version goes in the body and is compared server-side. */
  updateProperty(id: number, payload: Record<string, unknown>): Observable<AdminPropertyListItem> {
    return this.http
      .put<AdminPropertyListItem>(`${this.base}/admin/properties/${id}`, payload)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** Publish, withdraw, reserve or close a listing. Publishing needs properties.publish. */
  changePropertyStatus(
    id: number,
    payload: ChangePropertyStatusPayload,
  ): Observable<AdminPropertyListItem> {
    return this.http
      .patch<AdminPropertyListItem>(`${this.base}/admin/properties/${id}/status`, payload)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** Archive: soft delete on the server. A published or busy listing is refused with 409. */
  archiveProperty(id: number): Observable<void> {
    return this.http
      .delete<void>(`${this.base}/admin/properties/${id}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  priceHistory(id: number): Observable<PriceChangeItem[]> {
    return this.http
      .get<PriceChangeItem[]>(`${this.base}/admin/properties/${id}/price-history`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  listMedia(propertyId: number): Observable<PropertyMediaItem[]> {
    return this.http
      .get<PropertyMediaItem[]>(`${this.base}/admin/properties/${propertyId}/media`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  uploadMedia(propertyId: number, file: File, altAr: string | null): Observable<PropertyMediaItem> {
    const body = new FormData();
    body.append('file', file, file.name);
    if (altAr) body.append('altAr', altAr);
    return this.http
      .post<PropertyMediaItem>(`${this.base}/admin/properties/${propertyId}/media`, body)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  deleteMedia(propertyId: number, mediaId: number): Observable<void> {
    return this.http
      .delete<void>(`${this.base}/admin/properties/${propertyId}/media/${mediaId}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  reorderMedia(propertyId: number, mediaIds: number[]): Observable<PropertyMediaItem[]> {
    return this.http
      .put<PropertyMediaItem[]>(`${this.base}/admin/properties/${propertyId}/media/order`, {
        mediaIds,
      })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  setMediaAlt(
    propertyId: number,
    mediaId: number,
    altAr: string | null,
  ): Observable<PropertyMediaItem[]> {
    return this.http
      .patch<PropertyMediaItem[]>(
        `${this.base}/admin/properties/${propertyId}/media/${mediaId}/alt`,
        { altAr },
      )
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  listLeads(filters: Record<string, unknown>): Observable<PagedResult<LeadListItem>> {
    return this.http
      .get<PagedResult<LeadListItem>>(`${this.base}/admin/leads`, { params: toHttpParams(filters) })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  getLead(id: number): Observable<LeadDetail> {
    return this.http
      .get<LeadDetail>(`${this.base}/admin/leads/${id}`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  /** Every story, drafts included, newest original publication date first. */
  adminNews(): Observable<AdminNewsListItem[]> {
    return this.http.get<AdminNewsListItem[]>(`${this.base}/admin/news`);
  }

  /** Publishes or withdraws one story. The row version is what the reader last saw. */
  setNewsPublished(
    id: number,
    isPublished: boolean,
    rowVersion: string,
  ): Observable<AdminNewsListItem> {
    return this.http.post<AdminNewsListItem>(`${this.base}/admin/news/${id}/published`, {
      isPublished,
      rowVersion,
    });
  }

  /** One story with its body, so the editor opens on what is stored rather than on a blank form. */
  adminNewsItem(id: number): Observable<AdminNewsDetail> {
    return this.http.get<AdminNewsDetail>(`${this.base}/admin/news/${id}`);
  }

  /** Writes a new story as a draft. Going live is a separate decision on the list screen. */
  createNews(payload: SaveNewsPayload): Observable<AdminNewsListItem> {
    return this.http.post<AdminNewsListItem>(`${this.base}/admin/news`, payload);
  }

  /** Saves an edited story. The row version is what the editor loaded. */
  updateNews(id: number, payload: SaveNewsPayload): Observable<AdminNewsListItem> {
    return this.http.put<AdminNewsListItem>(`${this.base}/admin/news/${id}`, payload);
  }

  adminAchievements(): Observable<AdminAchievement[]> {
    return this.http.get<AdminAchievement[]>(`${this.base}/admin/achievements`);
  }

  adminAchievement(id: number): Observable<AdminAchievement> {
    return this.http.get<AdminAchievement>(`${this.base}/admin/achievements/${id}`);
  }

  createAchievement(payload: SaveAchievementPayload): Observable<AdminAchievement> {
    return this.http.post<AdminAchievement>(`${this.base}/admin/achievements`, payload);
  }

  updateAchievement(id: number, payload: SaveAchievementPayload): Observable<AdminAchievement> {
    return this.http.put<AdminAchievement>(`${this.base}/admin/achievements/${id}`, payload);
  }

  setAchievementPublished(id: number, isPublished: boolean, rowVersion: string): Observable<AdminAchievement> {
    return this.http.post<AdminAchievement>(`${this.base}/admin/achievements/${id}/published`, { isPublished, rowVersion });
  }

  moveAchievement(id: number, moveUp: boolean): Observable<AdminAchievement[]> {
    return this.http.post<AdminAchievement[]>(`${this.base}/admin/achievements/${id}/move`, { moveUp });
  }

  agents(): Observable<AgentOption[]> {
    return this.http
      .get<AgentOption[]>(`${this.base}/admin/agents`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  createLead(payload: CreateLeadPayload): Observable<LeadDetail> {
    return this.http
      .post<LeadDetail>(`${this.base}/admin/leads`, payload)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  logActivity(leadId: number, payload: LogActivityPayload): Observable<{ id: number }> {
    return this.http
      .post<{ id: number }>(`${this.base}/admin/leads/${leadId}/activities`, payload)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  changeLeadStage(
    leadId: number,
    payload: ChangeStagePayload,
    rowVersion?: string | null,
  ): Observable<LeadDetail> {
    const headers = rowVersion ? { 'If-Match': `"${rowVersion}"` } : undefined;
    return this.http
      .patch<LeadDetail>(`${this.base}/admin/leads/${leadId}/stage`, payload, { headers })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  createTask(payload: CreateTaskPayload): Observable<{ id: number }> {
    return this.http
      .post<{ id: number }>(`${this.base}/admin/tasks`, payload)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  completeTask(taskId: number, status: string, snoozeReason?: string | null): Observable<void> {
    return this.http
      .patch<void>(`${this.base}/admin/tasks/${taskId}`, {
        status,
        snoozeReason: snoozeReason ?? null,
      })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  scheduleViewing(payload: ScheduleViewingPayload): Observable<{ id: number }> {
    return this.http
      .post<{ id: number }>(`${this.base}/admin/viewings`, payload)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  followUps(days = 1): Observable<FollowUpItem[]> {
    return this.http
      .get<FollowUpItem[]>(`${this.base}/admin/follow-ups`, { params: toHttpParams({ days }) })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  inquiries(filters: Record<string, unknown>): Observable<PagedResult<InquiryListItem>> {
    return this.http
      .get<PagedResult<InquiryListItem>>(`${this.base}/admin/inquiries`, {
        params: toHttpParams(filters),
      })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }

  reports(): Observable<ReportsResponse> {
    return this.http
      .get<ReportsResponse>(`${this.base}/admin/reports`)
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
