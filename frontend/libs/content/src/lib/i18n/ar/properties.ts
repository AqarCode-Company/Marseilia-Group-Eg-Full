import { EN_PROPERTIES } from '../en/properties';

export const AR_PROPERTIES: Record<string, string> = Object.fromEntries(
  Object.keys(EN_PROPERTIES).map((key) => [key, key]),
);
