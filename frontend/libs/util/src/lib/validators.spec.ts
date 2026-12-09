import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { arabicError, egyptianMobileValidator, trueValidator } from './validators';

describe('egyptianMobileValidator', () => {
  const validate = egyptianMobileValidator();

  it('accepts a mobile written any of the usual ways', () => {
    expect(validate(new FormControl('01066675512'))).toBeNull();
    expect(validate(new FormControl('0106 667 5512'))).toBeNull();
  });

  it('rejects a landline and a short number', () => {
    expect(validate(new FormControl('0402253301'))).toEqual({ egyptianMobile: true });
    expect(validate(new FormControl('0106667'))).toEqual({ egyptianMobile: true });
  });

  it('lets an empty field pass so the required rule owns that case', () => {
    expect(validate(new FormControl(''))).toBeNull();
    expect(validate(new FormControl(null))).toBeNull();
  });
});

describe('trueValidator', () => {
  const validate = trueValidator();

  it('requires the box to be ticked', () => {
    expect(validate(new FormControl(true))).toBeNull();
    expect(validate(new FormControl(false))).toEqual({ required: true });
    expect(validate(new FormControl(null))).toEqual({ required: true });
  });
});

describe('arabicError', () => {
  it('returns the Arabic sentence for a known rule', () => {
    expect(arabicError({ egyptianMobile: true })).toBe('اكتب رقم موبايل مصري صحيح، مثال 01012345678');
  });

  it('falls back for a rule without a sentence', () => {
    expect(arabicError({ somethingElse: true })).toBe('تحقق من هذا الحقل');
  });

  it('returns null when there is no error object', () => {
    expect(arabicError(null)).toBeNull();
  });

  it('returns the generic sentence for an empty error object', () => {
    // Current behaviour: an object with no known rule falls through to the generic
    // sentence. No caller passes an empty object, and the assertion pins what it does.
    expect(arabicError({})).toBe('تحقق من هذا الحقل');
  });
});
