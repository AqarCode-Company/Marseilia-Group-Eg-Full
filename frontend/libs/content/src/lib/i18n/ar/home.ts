import { EN_HOME } from '../en/home';

export const AR_HOME: Record<string, string> = Object.fromEntries(
  Object.keys(EN_HOME).map((key) => [key, key]),
);
