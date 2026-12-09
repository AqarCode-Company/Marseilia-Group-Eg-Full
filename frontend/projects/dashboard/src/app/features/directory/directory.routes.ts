import { Routes } from '@angular/router';

/** Two screens over the same permission: the group's offices, and the office's own catalogue. */
export const DIRECTORY_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'branches' },
  {
    path: 'branches',
    loadComponent: () => import('./branches-admin.page').then((m) => m.BranchesAdminPage),
  },
  {
    path: 'projects',
    loadComponent: () => import('./projects-admin.page').then((m) => m.ProjectsAdminPage),
  },
];
