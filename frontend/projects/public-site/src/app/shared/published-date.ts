/**
 * The group's publication date, written the same way on the server and in the browser. Hand
 * formatting rather than toLocaleDateString because the server and the browser can disagree about
 * the locale and the hydrated page would flicker.
 */
export function publishedDate(value: string | null | undefined): string {
  if (!value) return '';
  const [date] = value.split('T');
  const [year, month, day] = date.split('-');
  return year && month && day ? `${year}/${month}/${day}` : date;
}
