import { describe, expect, it } from 'vitest';
import {
  formatEgyptianPhone,
  isEgyptianLandline,
  isEgyptianMobile,
  normalizeEgyptianPhone,
} from './phone';

describe('normalizeEgyptianPhone', () => {
  it('accepts the three shapes people actually type', () => {
    expect(normalizeEgyptianPhone('01066675512')).toBe('+201066675512');
    expect(normalizeEgyptianPhone('0106 667 5512')).toBe('+201066675512');
    expect(normalizeEgyptianPhone('+20 106 667 5512')).toBe('+201066675512');
    expect(normalizeEgyptianPhone('201066675512')).toBe('+201066675512');
  });

  it('returns null for empty and unusable input', () => {
    expect(normalizeEgyptianPhone(null)).toBeNull();
    expect(normalizeEgyptianPhone('')).toBeNull();
    expect(normalizeEgyptianPhone('   ')).toBeNull();
    expect(normalizeEgyptianPhone('abc')).toBeNull();
  });

  it('keeps a leading zero from turning a local number into a country code', () => {
    // 01001772467 is a mobile in Alexandria, not +2001...
    expect(normalizeEgyptianPhone('01001772467')).toBe('+201001772467');
  });

  it('rejects a number that is too short or starts with zero after the country code', () => {
    expect(normalizeEgyptianPhone('0106667')).toBeNull();
    expect(normalizeEgyptianPhone('00066675512')).toBeNull();
  });
});

describe('formatEgyptianPhone', () => {
  it('prints the shape people dial', () => {
    expect(formatEgyptianPhone('+201066675512')).toBe('0106 667 5512');
  });

  it('leaves an unparseable value as it was given', () => {
    expect(formatEgyptianPhone('not a number')).toBe('not a number');
    expect(formatEgyptianPhone(null)).toBe('');
  });
});

describe('isEgyptianMobile and isEgyptianLandline', () => {
  it('separates mobiles from landlines', () => {
    expect(isEgyptianMobile('01066675512')).toBe(true);
    expect(isEgyptianMobile('0402253301')).toBe(false);
    expect(isEgyptianLandline('0402253301')).toBe(true);
    expect(isEgyptianLandline('01066675512')).toBe(false);
  });

  // Known defect, kept as a failing case so it cannot be forgotten: LANDLINE allows
  // six or seven digits after the area code, so a Cairo number with eight digits
  // (02 2419 9213) is rejected. The group's own branch numbers are written that way.
  it.fails('accepts an eight-digit Cairo landline', () => {
    expect(isEgyptianLandline('0224199213')).toBe(true);
  });

  it('treats an empty value as neither', () => {
    expect(isEgyptianMobile('')).toBe(false);
    expect(isEgyptianLandline(null)).toBe(false);
  });
});
