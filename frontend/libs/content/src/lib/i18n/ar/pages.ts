import { EN_PAGES } from '../en/pages';

export const AR_PAGES: Record<string, string> = Object.fromEntries(
  Object.keys(EN_PAGES).map((key) => [key, key]),
);
