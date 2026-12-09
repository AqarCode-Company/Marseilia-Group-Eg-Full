import { Routes } from '@angular/router';

/** One screen, because there is one content-blocks API (#21). */
export const CONTENT_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./content-blocks.page').then((m) => m.ContentBlocksPage) },
];
