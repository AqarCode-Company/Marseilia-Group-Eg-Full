import { HttpInterceptorFn } from '@angular/common/http';
import { computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

/** One counter for the whole app, so the progress bar cannot flicker per request. */
export const LoadingState = (() => {
  const active = signal(0);
  return {
    active: active.asReadonly(),
    busy: computed(() => active() > 0),
    start: () => active.update((n) => n + 1),
    stop: () => active.update((n) => Math.max(0, n - 1)),
  };
})();

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  LoadingState.start();
  return next(req).pipe(finalize(() => LoadingState.stop()));
};
