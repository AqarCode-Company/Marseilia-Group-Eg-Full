import { Routes } from '@angular/router';

export const SETTINGS_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./settings.page').then((m) => m.SettingsPage) },
  { path: 'users', loadComponent: () => import('./users.page').then((m) => m.UsersPage) },
  { path: 'roles', loadComponent: () => import('./roles.page').then((m) => m.RolesPage) },
  { path: 'content', loadComponent: () => import('./content.page').then((m) => m.ContentPage) },
  { path: 'locations', loadComponent: () => import('./locations.page').then((m) => m.LocationsPage) },
  { path: 'audit', loadComponent: () => import('./audit.page').then((m) => m.AuditPage) },
];
