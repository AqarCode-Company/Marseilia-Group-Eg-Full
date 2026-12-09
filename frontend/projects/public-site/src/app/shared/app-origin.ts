import { InjectionToken } from '@angular/core';

/**
 * The origin the site is published under, or null when it cannot be established.
 *
 * The browser knows its own origin. The server does not: it renders behind a reverse proxy
 * that rewrites Host to the internal listener, so a canonical built from the SSR document
 * points at http://localhost:41829/. A canonical that names the wrong host is worse than no
 * canonical at all, so when the origin cannot be established nothing is published.
 */
export const APP_ORIGIN = new InjectionToken<string | null>('APP_ORIGIN', {
  providedIn: 'root',
  factory: () => (typeof location === 'undefined' ? null : location.origin),
});

export type HeaderReader = (name: string) => string | null | undefined;

/**
 * The public origin as the reverse proxy reports it.
 *
 * X-Forwarded-Host wins over Host because this host's proxy rewrites Host. A loopback or
 * private host is never published: it means the proxy did not tell us anything useful, and
 * the configured origin is the better answer, or none.
 */
export function originFromHeaders(read: HeaderReader, configured: string | null = null): string | null {
  const forwardedHost = first(read('x-forwarded-host'));
  const host = forwardedHost ?? first(read('host'));
  if (host && isPublicHost(host)) {
    const proto = (first(read('x-forwarded-proto')) ?? (forwardedHost ? 'https' : 'http')).toLowerCase();
    return `${proto === 'https' ? 'https' : 'http'}://${host}`;
  }
  return configured === null ? null : trimOrigin(configured);
}

function first(value: string | null | undefined): string | null {
  if (!value) return null;
  const head = value.split(',')[0].trim();
  return head.length > 0 ? head : null;
}

function trimOrigin(value: string): string | null {
  const trimmed = value.trim().replace(/\/+$/, '');
  return trimmed.length > 0 ? trimmed : null;
}

function isPublicHost(host: string): boolean {
  const bare = host.replace(/:\d+$/, '').toLowerCase();
  if (bare.startsWith('[')) return false;
  if (!bare.includes('.')) return false;
  if (bare.endsWith('.local') || bare.endsWith('.localhost')) return false;
  if (bare === 'localhost') return false;
  if (/^127\./.test(bare) || /^10\./.test(bare) || /^192\.168\./.test(bare)) return false;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(bare)) return false;
  if (/^169\.254\./.test(bare)) return false;
  return true;
}
