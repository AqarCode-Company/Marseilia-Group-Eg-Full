import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth.store';

/**
 * A signed-in user without the right is sent to /forbidden, not to /login: sending them to
 * log in again is how people conclude the tool is broken.
 */
export const permissionGuard = (code: string): CanActivateFn => () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  return store.can(code) ? true : router.createUrlTree(['/forbidden']);
};
