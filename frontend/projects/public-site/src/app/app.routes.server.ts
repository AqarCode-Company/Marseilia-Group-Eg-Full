import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * What search engines get, and what they do not. The static pages are prerendered;
 * anything that depends on live inventory is rendered on the server with a cache header.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'services', renderMode: RenderMode.Prerender },
  { path: 'group', renderMode: RenderMode.Prerender },
  { path: 'contact', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'terms', renderMode: RenderMode.Prerender },
  { path: 'properties', renderMode: RenderMode.Server },
  { path: 'property/:slug', renderMode: RenderMode.Server },
  { path: 'projects', renderMode: RenderMode.Server },
  { path: 'projects/:slug', renderMode: RenderMode.Server },
  { path: 'news', renderMode: RenderMode.Server },
  { path: 'news/:slug', renderMode: RenderMode.Server },
  { path: 'sell-or-rent', renderMode: RenderMode.Server },
  { path: 'request-property', renderMode: RenderMode.Server },
  // The wildcard covers /property/:slug and /projects/:slug too, and a prerendered
  // wildcard would demand getPrerenderParams for routes that must stay live. Server
  // mode keeps the 404 page rendered per request instead.
  { path: '**', renderMode: RenderMode.Server },
];
