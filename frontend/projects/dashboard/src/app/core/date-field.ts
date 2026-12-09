/**
 * A date typed by a person, in the dashboard's own language.
 *
 * The browser's native date input prints the month first whenever the browser's UI language says
 * so, whatever the page says: an Egyptian user reading 06/30/2027 types 30/06/2027 and the browser
 * refuses it. So the field is a text field whose order comes from the dashboard's language, and
 * this file is the only place that converts between that and the ISO date the API stores.
 */

const BIDI_MARKS = /[\u200e\u200f\u061c]/g;

export type DateField = 'day' | 'month' | 'year';

/** The language the dashboard is running in: the document says it, nothing else. */
export function dashboardLanguage(): string {
  const lang = typeof document === 'undefined' ? '' : document.documentElement.lang;
  return lang.trim() || 'ar';
}

/**
 * Digits as the API and the user both expect them. A date copied off an Arabic page arrives in
 * Arabic-Indic digits, and a keypad on an Arabic phone can produce them too.
 */
function latinDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));
}

/** Whether this language writes the day first, or the month first. Read from ICU, not guessed. */
export function dateFieldOrder(lang: string = dashboardLanguage()): DateField[] {
  const parts = new Intl.DateTimeFormat(`${lang}-u-nu-latn`, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date(Date.UTC(2027, 5, 30)));

  return parts
    .map((part) => part.type)
    .filter((type): type is DateField => type === 'day' || type === 'month' || type === 'year');
}

/** The shape to type, in words the reader of that language recognises. */
export function dateFormatHint(lang: string = dashboardLanguage()): string {
  const words: Record<DateField, string> = lang.startsWith('ar')
    ? { day: 'يوم', month: 'شهر', year: 'سنة' }
    : { day: 'DD', month: 'MM', year: 'YYYY' };

  return dateFieldOrder(lang)
    .map((field) => words[field])
    .join('/');
}

/** An ISO date (yyyy-mm-dd, as the API stores it) as the dashboard shows it. */
export function formatDateForDisplay(
  iso: string | null | undefined,
  lang: string = dashboardLanguage(),
): string {
  if (!iso) return '';

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return '';

  const values: Record<DateField, string> = { year: match[1], month: match[2], day: match[3] };
  return dateFieldOrder(lang)
    .map((field) => values[field])
    .join('/');
}

/**
 * What the person typed, as the ISO date the API takes, or null when it is not a real date.
 *
 * Both the language's own order and ISO are accepted, because people paste from spreadsheets.
 */
export function parseDateInput(
  text: string | null | undefined,
  lang: string = dashboardLanguage(),
): string | null {
  const cleaned = latinDigits(text ?? '')
    .replace(BIDI_MARKS, '')
    .trim();
  if (!cleaned) return null;

  const groups = cleaned.match(/\d+/g);
  if (!groups || groups.length !== 3) return null;

  let day: number;
  let month: number;
  let year: number;

  if (groups[0].length === 4) {
    [year, month, day] = groups.map(Number);
  } else {
    const order = dateFieldOrder(lang);
    const values = groups.map(Number);
    day = values[order.indexOf('day')];
    month = values[order.indexOf('month')];
    year = values[order.indexOf('year')];
  }

  if (groups.find((group) => group.length > 4)) return null;
  if (year < 1900 || year > 2200) return null;

  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  if (!real) return null;

  const two = (value: number) => String(value).padStart(2, '0');
  return `${year}-${two(month)}-${two(day)}`;
}
