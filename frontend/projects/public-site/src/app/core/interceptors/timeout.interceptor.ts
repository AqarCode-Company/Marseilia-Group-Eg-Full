import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TimeoutError, catchError, throwError, timeout } from 'rxjs';
import { I18nService } from '@marseilia/content';
import { ApiError } from '@marseilia/models';

/**
 * A shared host can take several seconds to wake an idle app pool, so a request gets fifteen
 * seconds before it is treated as failed. The shell never waits that long: the store stops
 * blocking the first paint after a couple of seconds and keeps retrying in the background.
 */
export const timeoutInterceptor: HttpInterceptorFn = (req, next) => {
  const i18n = inject(I18nService);
  return next(req).pipe(
    timeout(15000),
    catchError((error: unknown) =>
      throwError(() =>
        error instanceof TimeoutError
          ? new ApiError(0, i18n.t('السيرفر اتأخر في الرد. جرّب تحديث الصفحة.'))
          : error,
      ),
    ),
  );
};
