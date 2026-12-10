import { Routes } from '@angular/router';

export const PROJECT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./projects.page').then((m) => m.ProjectsPage),
    title: 'المشروعات',
  },
  {
    path: ':slug',
    loadComponent: () => import('./project-detail.page').then((m) => m.ProjectDetailPage),
  },
];
