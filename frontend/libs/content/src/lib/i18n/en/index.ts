import { EN_COMMON } from './common';
import { EN_HOME } from './home';
import { EN_PAGES } from './pages';
import { EN_PROPERTIES } from './properties';

export const ENGLISH: Record<string, string> = {
  ...EN_COMMON,
  ...EN_HOME,
  ...EN_PROPERTIES,
  ...EN_PAGES,
};
