import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { APP_ORIGIN } from './app-origin';
import { SeoService } from './seo.service';

function build(origin: string | null) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: APP_ORIGIN, useValue: origin },
      { provide: SiteBootstrapStore, useValue: { titleSuffix: () => '', block: () => null, linkedProject: signal(null) } },
    ],
  });
  return TestBed.inject(SeoService);
}

describe('SeoService canonical', () => {
  it('writes an absolute canonical from the known origin', () => {
    const seo = build('https://marseilia-gp.runasp.net');
    seo.setCanonical('/properties?b=2&a=1');
    const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    expect(link?.href).toBe('https://marseilia-gp.runasp.net/properties?a=1&b=2');
    link?.remove();
  });

  it('publishes no canonical when the origin is unknown', () => {
    const seo = build(null);
    seo.setCanonical('/contact');
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  });

  it('removes a stale canonical when the origin is unknown', () => {
    const stale = document.createElement('link');
    stale.rel = 'canonical';
    stale.href = 'http://localhost:41829/';
    document.head.appendChild(stale);
    build(null).setCanonical('/contact');
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  });
});
