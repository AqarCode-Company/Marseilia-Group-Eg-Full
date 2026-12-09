import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { isEgyptianMobile } from './phone';

export function egyptianMobileValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string | null;
    if (!value) return null;
    return isEgyptianMobile(value) ? null : { egyptianMobile: true };
  };
}

export function trueValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    control.value === true ? null : { required: true };
}

export const ARABIC_ERRORS: Record<string, string> = {
  required: 'هذا الحقل مطلوب',
  egyptianMobile: 'اكتب رقم موبايل مصري صحيح، مثال 01012345678',
  minlength: 'الرقم أقصر من اللازم',
  maxlength: 'الرقم أطول من اللازم',
  min: 'القيمة أصغر من المسموح',
  max: 'القيمة أكبر من المسموح',
  email: 'اكتب بريد إلكتروني صحيح',
};

export function arabicError(errors: Record<string, unknown> | null | undefined): string | null {
  if (!errors) return null;
  for (const key of Object.keys(errors)) {
    if (ARABIC_ERRORS[key]) return ARABIC_ERRORS[key];
  }
  return 'تحقق من هذا الحقل';
}
