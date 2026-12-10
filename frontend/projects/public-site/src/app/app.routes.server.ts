import { inject } from '@angular/core';
import { RenderMode, ServerRoute } from '@angular/ssr';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL, ProjectsApiService } from '@marseilia/data-access';

/**
 * What search engines get, and what they do not. The static pages and the group's project pages
 * are prerendered; anything that depends on live inventory is rendered on the server with a
 * cache header.
 *
 * The project pages are prerendered because their copy is the group's published copy, not
 * inventory: it changes when the office edits a project, not between two visits. Their data has
 * to exist while the site builds, which is what `npm run build:public` arranges - the committed
 * catalogue when no API is configured, the live API when one is.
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
  { path: 'projects', renderMode: RenderMode.Prerender },
  {
    path: 'projects/:slug',
    renderMode: RenderMode.Prerender,
    // One document per project the catalogue holds at build time. A project published later is
    // not missing: the fallback renders it on the server, and on the static host the router
    // fetches it in the browser.
    getPrerenderParams: async () => {
      const api = inject(ProjectsApiService);
      const base = inject(API_BASE_URL);
      try {
        const projects = await firstValueFrom(api.list());
        return projects.map((project) => ({ slug: project.slug }));
      } catch (error) {
        // A build with no catalogue in reach writes no project document, and the host serves the
        // shell for those routes, which the router fills in the browser. That is the site before
        // this change, not a broken one - but it is not what should be deployed, so say so.
        console.warn(
          `projects/:slug: no project catalogue at ${base} (${(error as Error).message}); ` +
            'their pages are left to the browser. Build with `npm run build:public`, which ' +
            'serves the committed catalogue when MARSEILIA_API_URL is not set.',
        );
        return [];
      }
    },
  },
  { path: 'news', renderMode: RenderMode.Server },
  { path: 'news/:slug', renderMode: RenderMode.Server },
  { path: 'sell-or-rent', renderMode: RenderMode.Server },
  { path: 'request-property', renderMode: RenderMode.Server },
  // The wildcard covers /property/:slug and /news/:slug too, and a prerendered wildcard would
  // demand getPrerenderParams for routes that must stay live. Server mode keeps the 404 page
  // rendered per request instead.
  { path: '**', renderMode: RenderMode.Server },
];
