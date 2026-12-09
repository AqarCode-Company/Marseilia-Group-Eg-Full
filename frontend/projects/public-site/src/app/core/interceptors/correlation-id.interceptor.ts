import { HttpInterceptorFn } from '@angular/common/http';

/**
 * One id per request, forwarded to the API and kept for the error screen. When a person
 * calls the office about a failed form, that id is the whole conversation.
 */
export const correlationIdInterceptor: HttpInterceptorFn = (req, next) => {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return next(req.clone({ setHeaders: { 'X-Request-Id': id } }));
};
