import { ApplicationConfig, inject, mergeApplicationConfig } from '@angular/core';
import { REQUEST } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { API_BASE_URL } from '@marseilia/data-access';
import { appConfig } from './app.config';
import { APP_ORIGIN, originFromHeaders } from './shared/app-origin';
import { serverRoutes } from './app.routes.server';

/**
 * The server talks to the API over the internal network, the browser talks to the public
 * host. During prerender there is no API at all, so the requests fail fast (connection
 * refused) and the pages render their honest empty states instead of hanging the build.
 */
/**
 * The public origin for canonical links and structured data. The proxy on this host rewrites
 * Host to the internal listener, so the headers are read first and a configured origin is the
 * fallback; with neither, no canonical is published.
 */
function publicOrigin(): string | null {
  const configured = process.env['MARSEILIA_PUBLIC_ORIGIN']
    ?? (process.env['WEBSITE_HOSTNAME'] ? `https://${process.env['WEBSITE_HOSTNAME']}` : null);
  const request = inject(REQUEST, { optional: true });
  return request ? originFromHeaders((name) => request.headers.get(name), configured) : configured;
}

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: APP_ORIGIN, useFactory: publicOrigin },
    {
      provide: API_BASE_URL,
      useValue: process.env['MARSEILIA_API_URL'] ?? 'http://127.0.0.1:5199/api/v1',
    },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
