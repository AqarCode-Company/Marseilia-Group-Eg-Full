import { EN_COMMON } from '../en/common';

export const AR_COMMON: Record<string, string> = {
  ...Object.fromEntries(Object.keys(EN_COMMON).map((key) => [key, key])),
  'تبديل اللغة': 'English version',
};
