import { describe, expect, it } from 'vitest';
import { dateFormatHint, formatDateForDisplay, parseDateInput } from './date-field';

describe('the date field follows the dashboard language', () => {
  it('shows an Arabic reader the day first', () => {
    expect(formatDateForDisplay('2027-06-30', 'ar')).toBe('30/06/2027');
    expect(dateFormatHint('ar')).toBe('يوم/شهر/سنة');
  });

  it('shows an American reader the month first, because ICU says so', () => {
    expect(formatDateForDisplay('2027-06-30', 'en-US')).toBe('06/30/2027');
    expect(dateFormatHint('en-US')).toBe('MM/DD/YYYY');
  });

  it('reads what the Arabic field displays back into the same ISO date', () => {
    expect(parseDateInput('30/06/2027', 'ar')).toBe('2027-06-30');
  });

  it('accepts a pasted ISO date, because spreadsheets hand one over', () => {
    expect(parseDateInput('2027-06-30', 'ar')).toBe('2027-06-30');
  });

  it('accepts Arabic-Indic digits, because an Arabic keypad can produce them', () => {
    expect(parseDateInput('٣٠/٠٦/٢٠٢٧', 'ar')).toBe('2027-06-30');
  });

  it('refuses a day that does not exist rather than rolling it into the next month', () => {
    expect(parseDateInput('31/02/2027', 'ar')).toBeNull();
  });

  it('refuses the wrong order for the language instead of quietly swapping day and month', () => {
    expect(parseDateInput('30/06/2027', 'en-US')).toBeNull();
  });

  it('treats an empty field as no date at all', () => {
    expect(parseDateInput('', 'ar')).toBeNull();
    expect(parseDateInput(null, 'ar')).toBeNull();
    expect(formatDateForDisplay(null, 'ar')).toBe('');
  });
});
