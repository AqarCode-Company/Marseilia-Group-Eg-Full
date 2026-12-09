import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { CreateInquiryRequest, CreateInquiryResponse } from '@marseilia/models';
import { API_BASE_URL } from './api-base-url.token';
import { mapHttpError } from './api-error.mapper';

@Injectable({ providedIn: 'root' })
export class InquiriesApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  /** The key is generated once per form render so a double tap creates one lead, not two. */
  submit(payload: CreateInquiryRequest, idempotencyKey: string): Observable<CreateInquiryResponse> {
    return this.http
      .post<CreateInquiryResponse>(`${this.base}/public/inquiries`, payload, {
        headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
      })
      .pipe(catchError((e) => throwError(() => mapHttpError(e))));
  }
}
