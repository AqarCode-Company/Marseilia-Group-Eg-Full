import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { API_BASE_URL } from '@marseilia/data-access';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

/**
 * The server talks to the API over the internal network, the browser talks to the public
 * host. During prerender there is no API at all, so the requests fail fast (connection
 * refused) and the pages render their honest empty states instead of hanging the build.
 */
const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    {
      provide: API_BASE_URL,
      useValue: process.env['MARSEILIA_API_URL'] ?? 'http://127.0.0.1:5199/api/v1',
    },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
