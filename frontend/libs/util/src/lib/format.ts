/**
 * Formatting is a shared concern, not a component one: the public site, the dashboard
 * and the PDF-style reports must print the same price the same way.
 *
 * Every number that leaves this file is wrapped for RTL by the template (`<bdi class="numeric">`),
 * because a currency symbol after a Latin-digit number jumps sides without isolation.
 */

const arabicNumber = new Intl.NumberFormat('ar-EG', {
  maximumFractionDigits: 0,
});

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  return arabicNumber.format(value);
}

export function formatPrice(
  value: number | null | undefined,
  currency = 'EGP',
  priceOnRequest = false,
): string {
  if (priceOnRequest || value === null || value === undefined) return 'السعر عند الطلب';
  const suffix = currency === 'EGP' ? 'ج.م' : currency;
  return `${formatNumber(value)} ${suffix}`;
}

export function formatArea(sqm: number | null | undefined): string {
  if (sqm === null || sqm === undefined) return 'المساحة غير محددة';
  return `${formatNumber(sqm)} م²`;
}

export function formatRentPeriod(period: string | null | undefined): string {
  switch (period) {
    case 'month':
      return 'شهرياً';
    case 'year':
      return 'سنوياً';
    case 'quarter':
      return 'كل ٣ شهور';
    default:
      return '';
  }
}

/** "1 250 000 ج.م" reads badly on a phone; a short form is used in cards only. */
export function formatPriceShort(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'السعر عند الطلب';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)} مليون ج.م`;
  if (value >= 1_000) return `${formatNumber(Math.round(value / 1000))} ألف ج.م`;
  return formatPrice(value);
}

export function formatBedrooms(count: number | null | undefined): string {
  if (!count) return 'استوديو';
  return count === 1 ? 'غرفة واحدة' : `${formatNumber(count)} غرف`;
}

export function formatBathrooms(count: number | null | undefined): string {
  if (!count) return '';
  return count === 1 ? 'حمام واحد' : `${formatNumber(count)} حمام`;
}

export function formatFloor(floor: number | null | undefined): string {
  if (floor === null || floor === undefined) return '';
  if (floor === 0) return 'أرضي';
  return `الدور ${formatNumber(floor)}`;
}
