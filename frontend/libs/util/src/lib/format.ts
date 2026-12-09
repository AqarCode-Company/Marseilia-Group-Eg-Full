/**
 * Formatting is a shared concern, not a component one: the public site, the dashboard
 * and the PDF-style reports must print the same price the same way.
 *
 * Every number that leaves this file is wrapped for RTL by the template (`<bdi class="numeric">`),
 * because a currency symbol after a Latin-digit number jumps sides without isolation.
 *
 * Language is a parameter, not an assumption: the digits and the unit words follow the page. A
 * caller that says nothing gets Arabic, which is what the dashboard wants, and the public site
 * passes the dictionary and the page language so an English page never prints Arabic-Indic digits
 * or an Arabic unit next to an English heading.
 */

export type FormatLanguage = 'ar' | 'en';

/** The shape of I18nService.t: takes the Arabic source string, returns the page's wording. */
export type Translate = (source: string) => string;

const asIs: Translate = (value) => value;

const NUMBERS: Record<FormatLanguage, Intl.NumberFormat> = {
  ar: new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 0 }),
  en: new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 }),
};

export function formatNumber(value: number | null | undefined, lang: FormatLanguage = 'ar'): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  return NUMBERS[lang].format(value);
}

export function formatPrice(
  value: number | null | undefined,
  currency = 'EGP',
  priceOnRequest = false,
  t: Translate = asIs,
  lang: FormatLanguage = 'ar',
): string {
  if (priceOnRequest || value === null || value === undefined) return t('السعر عند الطلب');
  const suffix = currency === 'EGP' ? t('ج.م') : currency;
  return `${formatNumber(value, lang)} ${suffix}`;
}

export function formatArea(
  sqm: number | null | undefined,
  t: Translate = asIs,
  lang: FormatLanguage = 'ar',
): string {
  if (sqm === null || sqm === undefined) return t('المساحة غير محددة');
  return `${formatNumber(sqm, lang)} ${t('م²')}`;
}

export function formatRentPeriod(period: string | null | undefined, t: Translate = asIs): string {
  switch (period) {
    case 'month':
      return t('شهرياً');
    case 'year':
      return t('سنوياً');
    case 'quarter':
      return t('كل ٣ شهور');
    default:
      return '';
  }
}

/** "1 250 000 ج.م" reads badly on a phone; a short form is used in cards only. */
export function formatPriceShort(
  value: number | null | undefined,
  t: Translate = asIs,
  lang: FormatLanguage = 'ar',
): string {
  if (value === null || value === undefined) return t('السعر عند الطلب');
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)} ${t('مليون ج.م')}`;
  }
  if (value >= 1_000) return `${formatNumber(Math.round(value / 1000), lang)} ${t('ألف ج.م')}`;
  return formatPrice(value, 'EGP', false, t, lang);
}

export function formatBedrooms(
  count: number | null | undefined,
  t: Translate = asIs,
  lang: FormatLanguage = 'ar',
): string {
  if (!count) return t('استوديو');
  return count === 1 ? t('غرفة واحدة') : `${formatNumber(count, lang)} ${t('غرف')}`;
}

export function formatBathrooms(
  count: number | null | undefined,
  t: Translate = asIs,
  lang: FormatLanguage = 'ar',
): string {
  if (!count) return '';
  return count === 1 ? t('حمام واحد') : `${formatNumber(count, lang)} ${t('حمام')}`;
}

export function formatFloor(
  floor: number | null | undefined,
  t: Translate = asIs,
  lang: FormatLanguage = 'ar',
): string {
  if (floor === null || floor === undefined) return '';
  if (floor === 0) return t('أرضي');
  return `${t('الدور')} ${formatNumber(floor, lang)}`;
}
