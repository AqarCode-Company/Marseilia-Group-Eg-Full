import { Routes } from '@angular/router';

export const CRM_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./leads-list.page').then((m) => m.LeadsListPage) },
  { path: 'pipeline', loadComponent: () => import('./pipeline.page').then((m) => m.PipelinePage) },
  { path: 'inquiries', loadComponent: () => import('./inquiries.page').then((m) => m.InquiriesPage) },
  { path: ':id', loadComponent: () => import('./lead-detail.page').then((m) => m.LeadDetailPage) },
];
