import { HttpInterceptorFn } from '@angular/common/http';
import { newRequestId } from '../../shared/request-id';

/**
 * One id per request, forwarded to the API and kept for the error screen. When a person
 * calls the office about a failed form, that id is the whole conversation.
 */
export const correlationIdInterceptor: HttpInterceptorFn = (req, next) => {
  const id = newRequestId();
  return next(req.clone({ setHeaders: { 'X-Request-Id': id } }));
};
