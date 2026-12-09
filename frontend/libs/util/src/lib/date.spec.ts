import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, relativeArabic, toIsoDate } from './date';

describe('formatDate', () => {
  it('formats in Arabic and keeps an invalid date empty', () => {
    expect(formatDate('2026-12-09T00:00:00Z')).toContain('٢٠٢٦');
    expect(formatDate('not a date')).toBe('');
    expect(formatDate(null)).toBe('');
  });
});

describe('formatDateTime', () => {
  it('joins the date and the time', () => {
    const value = formatDateTime('2026-12-09T09:30:00Z');
    expect(value).toContain('٢٠٢٦');
    expect(value).toContain(' - ');
  });

  it('keeps a missing value empty', () => {
    expect(formatDateTime(undefined)).toBe('');
  });
});

describe('relativeArabic', () => {
  const day = 86_400_000;

  it('names today, tomorrow and yesterday', () => {
    expect(relativeArabic(new Date())).toBe('اليوم');
    expect(relativeArabic(new Date(Date.now() + day))).toBe('غداً');
    expect(relativeArabic(new Date(Date.now() - day))).toBe('أمس');
  });

  it('counts days in both directions', () => {
    expect(relativeArabic(new Date(Date.now() + 5 * day))).toBe('بعد 5 يوم');
    expect(relativeArabic(new Date(Date.now() - 3 * day))).toBe('متأخر 3 يوم');
  });

  it('switches to a date once the gap is a month or more', () => {
    expect(relativeArabic(new Date(Date.now() + 60 * day))).toContain('٢٠');
  });

  it('keeps an invalid value empty', () => {
    expect(relativeArabic('not a date')).toBe('');
    expect(relativeArabic(null)).toBe('');
  });
});

describe('toIsoDate', () => {
  it('keeps the local calendar day instead of shifting to UTC', () => {
    // 23:30 local on the 9th is the 10th in UTC for a positive offset, and the
    // form field must still say the 9th.
    const local = new Date(2026, 11, 9, 23, 30);
    expect(toIsoDate(local)).toBe('2026-12-09');
  });
});
