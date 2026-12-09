import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideClientHydration, withEventReplay, withIncrementalHydration } from '@angular/platform-browser';
import { TitleStrategy, provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { API_BASE_URL } from '@marseilia/data-access';
import { SiteBootstrapStore } from '@marseilia/content';
import { routes } from './app.routes';
import { SiteTitleStrategy } from './core/site-title.strategy';
import { correlationIdInterceptor } from './core/interceptors/correlation-id.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { timeoutInterceptor } from './core/interceptors/timeout.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    provideHttpClient(withFetch(), withInterceptors([correlationIdInterceptor, timeoutInterceptor, errorInterceptor])),
    provideClientHydration(withEventReplay(), withIncrementalHydration()),
    { provide: TitleStrategy, useClass: SiteTitleStrategy },
    { provide: API_BASE_URL, useValue: '/api/v1' },
    // The header must not flash an empty phone number, and the SSR HTML has to carry
    // the real identity values, so the shell waits for this one call.
    provideAppInitializer(() => inject(SiteBootstrapStore).load()),
  ],
};
