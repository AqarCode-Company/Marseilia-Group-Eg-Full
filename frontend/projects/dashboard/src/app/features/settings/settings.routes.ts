import { Routes } from '@angular/router';

/**
 * One screen, because there is one settings API. Content blocks moved to their own screen when
 * #21 gave them an endpoint. Users, roles, locations and the audit log have no admin endpoints
 * yet; a page that says "coming soon" is a page that lies to the office, so those routes are gone
 * until the API behind them exists.
 */
export const SETTINGS_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./settings.page').then((m) => m.SettingsPage) },
];
