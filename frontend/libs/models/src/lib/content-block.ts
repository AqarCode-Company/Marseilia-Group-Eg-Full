/**
 * One row per block key and language, as /api/v1/admin/content-blocks answers it. The Arabic row
 * is the source; an English row may be empty and the public site then falls back to Arabic. Key
 * and language are immutable once the row exists.
 */
export interface ContentBlockRow {
  id: number;
  key: string;
  locale: string;
  title: string | null;
  bodyHtml: string | null;
  isPublished: boolean;
  verificationStatus: string;
  updatedAtUtc: string;
}

export interface ContentBlockCreate {
  key: string;
  locale: string;
  title: string | null;
  bodyHtml: string | null;
  isPublished: boolean;
  verificationStatus: string;
}

export interface ContentBlockUpdate extends ContentBlockCreate {
  id: number;
}
