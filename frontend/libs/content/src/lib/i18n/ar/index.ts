import { AR_COMMON } from './common';
import { AR_HOME } from './home';
import { AR_PAGES } from './pages';
import { AR_PROPERTIES } from './properties';

export const ARABIC: Record<string, string> = {
  ...AR_COMMON,
  ...AR_HOME,
  ...AR_PROPERTIES,
  ...AR_PAGES,
};
