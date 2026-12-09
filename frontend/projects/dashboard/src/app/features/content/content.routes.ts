import { Routes } from '@angular/router';

/** The content screens managed by the office without a deploy. */
export const CONTENT_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./content-blocks.page').then((m) => m.ContentBlocksPage) },
  { path: 'news', loadComponent: () => import('./news-admin.page').then((m) => m.NewsAdminPage) },
  { path: 'news/new', loadComponent: () => import('./news-editor.page').then((m) => m.NewsEditorPage) },
  { path: 'news/:id/edit', loadComponent: () => import('./news-editor.page').then((m) => m.NewsEditorPage) },
  { path: 'achievements', loadComponent: () => import('./achievements.page').then((m) => m.AchievementsPage) },
  { path: 'achievements/new', loadComponent: () => import('./achievement-editor.page').then((m) => m.AchievementEditorPage) },
  { path: 'achievements/:id/edit', loadComponent: () => import('./achievement-editor.page').then((m) => m.AchievementEditorPage) },
];
