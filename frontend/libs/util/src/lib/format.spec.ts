import { describe, expect, it } from 'vitest';
import {
  formatArea,
  formatBedrooms,
  formatNumber,
  formatPrice,
  formatPriceShort,
  formatRentPeriod,
} from './format';

describe('formatNumber', () => {
  it('formats in Arabic digits and drops fractions', () => {
    expect(formatNumber(1250)).toBe('١٬٢٥٠');
  });

  it('returns an empty string for a missing value', () => {
    expect(formatNumber(null)).toBe('');
    expect(formatNumber(undefined)).toBe('');
    expect(formatNumber(Number.NaN)).toBe('');
  });
});

describe('formatPrice', () => {
  it('appends the Egyptian pound suffix', () => {
    expect(formatPrice(1_250_000)).toBe('١٬٢٥٠٬٠٠٠ ج.م');
  });

  it('says the price is on request instead of printing zero', () => {
    expect(formatPrice(null)).toBe('السعر عند الطلب');
    expect(formatPrice(900_000, 'EGP', true)).toBe('السعر عند الطلب');
  });

  it('keeps a currency it does not translate', () => {
    expect(formatPrice(1000, 'USD')).toBe('١٬٠٠٠ USD');
  });
});

describe('formatPriceShort', () => {
  it('shortens millions and thousands', () => {
    expect(formatPriceShort(2_000_000)).toBe('2 مليون ج.م');
    expect(formatPriceShort(1_500_000)).toBe('1.5 مليون ج.م');
    expect(formatPriceShort(250_000)).toBe('٢٥٠ ألف ج.م');
  });

  it('falls back to the full price under a thousand', () => {
    expect(formatPriceShort(750)).toBe('٧٥٠ ج.م');
    expect(formatPriceShort(null)).toBe('السعر عند الطلب');
  });
});

describe('formatArea, formatBedrooms and formatRentPeriod', () => {
  it('marks a missing area instead of printing nothing', () => {
    expect(formatArea(null)).toBe('المساحة غير محددة');
    expect(formatArea(120)).toBe('١٢٠ م²');
  });

  it('calls zero bedrooms a studio', () => {
    expect(formatBedrooms(0)).toBe('استوديو');
    expect(formatBedrooms(1)).toBe('غرفة واحدة');
    expect(formatBedrooms(3)).toBe('٣ غرف');
  });

  it('translates the rent periods the API sends', () => {
    expect(formatRentPeriod('month')).toBe('شهرياً');
    expect(formatRentPeriod('year')).toBe('سنوياً');
    expect(formatRentPeriod('quarter')).toBe('كل ٣ شهور');
    expect(formatRentPeriod('fortnight')).toBe('');
    expect(formatRentPeriod(null)).toBe('');
  });
});
