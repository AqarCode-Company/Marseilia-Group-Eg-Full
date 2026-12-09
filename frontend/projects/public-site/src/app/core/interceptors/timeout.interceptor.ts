import { HttpInterceptorFn } from '@angular/common/http';
import { TimeoutError, catchError, throwError, timeout } from 'rxjs';
import { ApiError } from '@marseilia/models';

/**
 * A render must never wait on a slow API. After 5 seconds the page shows its retry state;
 * the server-rendered shell is worth more than a complete page that never arrives.
 */
export const timeoutInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    timeout(5000),
    catchError((error: unknown) =>
      throwError(() =>
        error instanceof TimeoutError
          ? new ApiError(0, 'السيرفر اتأخر في الرد. جرّب تحديث الصفحة.')
          : error,
      ),
    ),
  );
