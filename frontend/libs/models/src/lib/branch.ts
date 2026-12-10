/**
 * One office from /api/v1/public/branches. These are the group's published offices, not the
 * office this site belongs to: that one is described by the site's own contact settings, and the
 * two are kept apart so a corporate switchboard can never overwrite the number a customer calls.
 *
 * Anything the group does not publish is null, including Jeddah's street address and telephone.
 */
export interface BranchRow {
  id: number;
  slug: string;
  kind: string;
  nameAr: string;
  nameEn: string | null;
  addressAr: string | null;
  addressEn: string | null;
  phone: string | null;
  phoneAlt: string | null;
  phoneAlt2: string | null;
  fax: string | null;
  mobile: string | null;
  latitude: number | null;
  longitude: number | null;
  verificationStatus: string;
  sortOrder: number;
}

/**
 * One office as /api/v1/admin/branches answers it: the public fields plus the two things only the
 * dashboard shows, where the row came from and when it was last checked. The slug is the public
 * address and is chosen once, so it never appears in the update payload.
 */
export interface BranchAdminRow {
  id: number;
  slug: string;
  kind: string;
  nameAr: string;
  nameEn: string | null;
  addressAr: string | null;
  addressEn: string | null;
  phone: string | null;
  phoneAlt: string | null;
  phoneAlt2: string | null;
  fax: string | null;
  mobile: string | null;
  latitude: number | null;
  longitude: number | null;
  sourceUrl: string | null;
  lastVerifiedAtUtc: string | null;
  verificationStatus: string;
  isPublished: boolean;
  sortOrder: number;
}

export interface BranchAdminCreate {
  slug: string;
  kind: string;
  nameAr: string;
  nameEn: string | null;
  addressAr: string | null;
  addressEn: string | null;
  phone: string | null;
  phoneAlt: string | null;
  phoneAlt2: string | null;
  fax: string | null;
  mobile: string | null;
  latitude: number | null;
  longitude: number | null;
  sourceUrl: string | null;
  verificationStatus: string;
  sortOrder: number;
}

export interface BranchAdminUpdate extends Omit<BranchAdminCreate, 'slug'> {
  id: number;
}
