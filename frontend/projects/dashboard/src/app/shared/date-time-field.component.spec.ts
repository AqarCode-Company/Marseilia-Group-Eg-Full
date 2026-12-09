import { describe, expect, it } from 'vitest';
import { displayValue, parseDateTimeInput } from './date-time-field.component';

describe('the date and time field', () => {
  it('reads the day first, the way the Arabic dashboard shows it', () => {
    expect(parseDateTimeInput('30/06/2027 14:30')).toBe('2027-06-30T14:30');
  });

  it('takes the same date pasted as ISO, and Arabic-Indic digits', () => {
    expect(parseDateTimeInput('2027-06-30 09:05')).toBe('2027-06-30T09:05');
    expect(parseDateTimeInput('٣٠/٠٦/٢٠٢٧ ١٤:٣٠')).toBe('2027-06-30T14:30');
  });

  it('rejects a date that does not exist, and a clock that does not exist', () => {
    expect(parseDateTimeInput('31/02/2027 10:00')).toBeNull();
    expect(parseDateTimeInput('30/06/2027 24:00')).toBeNull();
    expect(parseDateTimeInput('30/06/2027 10:75')).toBeNull();
  });

  it("gives back nothing for empty text, so a required validator stays the form's business", () => {
    expect(parseDateTimeInput('   ')).toBeNull();
  });

  it("shows a stored value in the language's order and normalises what was typed", () => {
    expect(displayValue('2027-06-30T09:05:00')).toBe('30/06/2027 09:05');
    expect(displayValue('')).toBe('');
  });
});
