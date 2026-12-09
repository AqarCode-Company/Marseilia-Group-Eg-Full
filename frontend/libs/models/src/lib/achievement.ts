/**
 * One item the group publishes in its achievements section, as the office lists it. No image: the
 * office has not been given the group's marks, so the client has nothing to render and nothing to
 * guess at.
 */
export interface Achievement {
  slug: string;
  nameAr: string;
  nameEn: string | null;
  /** project, mall, brand or other. */
  kind: string;
  locationLineAr: string | null;
  descriptionAr: string | null;
  sourceUrl: string | null;
}
