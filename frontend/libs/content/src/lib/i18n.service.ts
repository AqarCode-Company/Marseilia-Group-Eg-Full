import { Injectable, inject } from '@angular/core';
import { LanguageService } from './language.service';
import { ARABIC } from './i18n/ar';
import { ENGLISH } from './i18n/en';

/**
 * The site's UI wording. Every literal the templates carry in Arabic goes through `t()`, which
 * returns the English wording when the visitor switched language and the Arabic literal otherwise.
 * Content that comes from the database is translated by the API's `?lang=` locale, not here; this
 * covers the chrome: navigation, buttons, labels, placeholders, empty states and validation text.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly language = inject(LanguageService);

  readonly isArabic = this.language.isArabic;

  /** The English wording of an Arabic literal, or the literal itself in Arabic. */
  t(source: string): string {
    if (this.language.isArabic()) return ARABIC[source] ?? source;
    return ENGLISH[source] ?? source;
  }

  /** A list of literals, translated in order. */
  all(sources: readonly string[]): string[] {
    return sources.map((source) => this.t(source));
  }

  /** Pick the localized field from an API object (`ar` when Arabic, `en ?? ar` when English). */
  pick(ar: string | null | undefined, en?: string | null): string {
    return (this.language.isArabic() ? ar : (en ?? ar)) ?? '';
  }
}
