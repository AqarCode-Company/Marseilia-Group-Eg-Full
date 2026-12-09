import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../core/unsaved-changes.guard';

export const PROPERTY_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./properties-list.page').then((m) => m.PropertiesListPage) },
  {
    path: 'new',
    loadComponent: () => import('./property-editor.page').then((m) => m.PropertyEditorPage),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./property-editor.page').then((m) => m.PropertyEditorPage),
    canDeactivate: [unsavedChangesGuard],
  },
  { path: ':id/media', loadComponent: () => import('./media-manager.page').then((m) => m.MediaManagerPage) },
  { path: ':id/price-history', loadComponent: () => import('./price-history.page').then((m) => m.PriceHistoryPage) },
];
