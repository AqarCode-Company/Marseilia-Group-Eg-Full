import { InjectionToken } from '@angular/core';

/**
 * The API root without a trailing slash, for example `/api/v1` in the browser and
 * `http://delta-api:8080/api/v1` on the SSR server. Set once per application in
 * app.config.ts (browser) and app.config.server.ts (server); nothing else reads an
 * environment file directly.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '/api/v1',
});
