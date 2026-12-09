import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { permissionGuard } from './core/permission.guard';
import { ShellComponent } from './core/shell.component';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage) },
  {
    path: '',
    canActivate: [authGuard],
    component: ShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'today' },
      { path: 'today', loadComponent: () => import('./features/today/today.page').then((m) => m.TodayPage) },
      {
        path: 'properties',
        loadChildren: () => import('./features/properties/properties.routes').then((m) => m.PROPERTY_ROUTES),
        canActivate: [permissionGuard('properties.read')],
      },
      {
        path: 'crm',
        loadChildren: () => import('./features/crm/crm.routes').then((m) => m.CRM_ROUTES),
        canActivate: [permissionGuard('leads.read')],
      },
      {
        path: 'reports',
        loadChildren: () => import('./features/reports/reports.routes').then((m) => m.REPORT_ROUTES),
        canActivate: [permissionGuard('reports.read')],
      },
      {
        path: 'content',
        loadChildren: () => import('./features/content/content.routes').then((m) => m.CONTENT_ROUTES),
        canActivate: [permissionGuard('settings.manage')],
      },
      {
        path: 'directory',
        loadChildren: () =>
          import('./features/directory/directory.routes').then((m) => m.DIRECTORY_ROUTES),
        canActivate: [permissionGuard('settings.manage')],
      },
      {
        path: 'settings',
        loadChildren: () => import('./features/settings/settings.routes').then((m) => m.SETTINGS_ROUTES),
        canActivate: [permissionGuard('settings.manage')],
      },
      { path: 'forbidden', loadComponent: () => import('./features/auth/forbidden.page').then((m) => m.ForbiddenPage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
