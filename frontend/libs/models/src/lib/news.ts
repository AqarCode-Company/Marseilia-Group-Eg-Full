/**
 * A story the group published, as the archive lists it. The date is the group's original
 * publication date, not the date the office added the row.
 */
export interface NewsSummary {
  slug: string;
  titleAr: string;
  titleEn: string | null;
  excerptAr: string | null;
  heroImageUrl: string | null;
  publishedAtUtc: string;
}

export interface NewsDetail extends NewsSummary {
  bodyAr: string | null;
  /** The group's own page for this story. Null only if a row was stored without one. */
  sourceUrl: string | null;
}
