import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';

/**
 * The single place a document title is built: the route supplies the page name, the
 * suffix comes from the brand store. A rename therefore never needs a route edit.
 */
@Injectable({ providedIn: 'root' })
export class SiteTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly store = inject(SiteBootstrapStore);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page ? `${page} ${this.store.titleSuffix()}` : this.store.siteName());
  }
}
