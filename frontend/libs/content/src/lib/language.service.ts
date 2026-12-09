import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';

export type SiteLanguage = 'ar' | 'en';

const STORAGE_KEY = 'marseilia.lang';

/**
 * The site's language. Arabic is the source of truth; English is offered only when the database
 * holds English rows for it, which the bootstrap tells us. The choice is stored and re-applied by
 * the inline script in index.html before the first paint, so a returning English visitor never
 * sees the Arabic document flash.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly doc = inject(DOCUMENT);
  private readonly _lang = signal<SiteLanguage>(this.initial());
  readonly lang = this._lang.asReadonly();
  readonly isArabic = computed(() => this._lang() === 'ar');
  /** What the toggle offers next: the other language. */
  readonly otherLabel = computed(() => (this._lang() === 'ar' ? 'EN' : 'ع'));

  set(lang: SiteLanguage): void {
    this._lang.set(lang);
    const root = this.doc.documentElement;
    root.setAttribute('lang', lang);
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Private mode: the language still applies for this visit.
    }
  }

  private initial(): SiteLanguage {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ar') return saved;
    } catch {
      // fall through to Arabic
    }
    return 'ar';
  }
}
