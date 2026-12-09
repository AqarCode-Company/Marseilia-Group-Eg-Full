import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';
import { SiteBootstrapStore } from '@marseilia/content';
import { APP_ORIGIN } from './app-origin';

/**
 * Titles, canonical links and structured data live here rather than in each page, so the
 * city suffix and the canonical rule cannot drift page by page.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly store = inject(SiteBootstrapStore);
  private readonly origin = inject(APP_ORIGIN);

  /**
   * Called once by the shell. Every navigation ends with a canonical naming the page it landed on,
   * unless the page already named itself: a page that passes canonicalPath knows its own address
   * better than the raw URL does, and its choice stands.
   */
  init(): void {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.namedByPage = false;
        return;
      }
      if (event instanceof NavigationEnd && !this.namedByPage) {
        this.setCanonical();
      }
    });
  }

  /** True once the current page has set its own canonical. */
  private namedByPage = false;

  set(input: { title: string; description?: string; image?: string; canonicalPath?: string; noIndex?: boolean }): void {
    this.title.setTitle(`${input.title} ${this.store.titleSuffix()}`);
    if (input.description) {
      this.meta.updateTag({ name: 'description', content: input.description });
      this.meta.updateTag({ property: 'og:description', content: input.description });
    }
    this.meta.updateTag({ property: 'og:title', content: input.title });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    if (input.image) this.meta.updateTag({ property: 'og:image', content: input.image });
    this.namedByPage = true;
    this.setCanonical(input.canonicalPath);
    this.meta.updateTag({ name: 'robots', content: input.noIndex ? 'noindex,follow' : 'index,follow' });
  }

  setNoIndex(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex,follow' });
  }

  /**
   * Query parameters are sorted so two filter orders produce one canonical URL. With no
   * known origin nothing is published, and any canonical left over from an earlier render
   * is removed rather than left to stand.
   */
  setCanonical(path?: string): void {
    if (!this.origin) {
      this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.remove();
      return;
    }
    const url = new URL(path ?? this.router.url, this.origin);
    url.searchParams.sort();
    let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = url.toString();
  }

  setJsonLd(id: string, data: Record<string, unknown>): void {
    let script = this.document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = this.document.createElement('script');
      script.id = id;
      script.type = 'application/ld+json';
      this.document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
  }
}
