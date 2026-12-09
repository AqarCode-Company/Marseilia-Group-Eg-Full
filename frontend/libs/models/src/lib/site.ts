export type VerificationStatus = 'Confirmed' | 'Probable' | 'Observed' | 'Unverified';

export interface SiteIdentity {
  tradingNameAr: string | null;
  tradingNameEn: string | null;
  groupNameAr: string | null;
  groupWebsite: string | null;
  relationAr: string | null;
  servicesAr: string | null;
  categoryAr: string | null;
  linkedProjectAr: string | null;
  groupSloganAltAr: string | null;
  groupExperienceAr: string | null;
  groupFamiliesAr: string | null;
  groupProjectsCountAr: string | null;
  groupTaglineAr: string | null;
  branchNameAr: string | null;
  cityAr: string;
  verificationStatus: VerificationStatus;
  identityConfirmed: boolean;
}

export interface SiteContact {
  phoneMobile: string | null;
  phoneMobileAlt: string | null;
  phoneMobileAlt2: string | null;
  phoneLandline: string | null;
  phoneLandlineAlt: string | null;
  hotline: string | null;
  whatsApp: string | null;
  email: string | null;
  addressAr: string | null;
  addressFull: string | null;
  plusCode: string | null;
  latitude: number | null;
  longitude: number | null;
  hours: string | null;
}

export interface SiteBranding {
  logoUrl: string | null;
  primaryColor: string;
  accentColor: string;
  inkColor: string;
  surfaceColor: string;
}

export interface SiteFlags {
  showPrices: boolean;
  showReviews: boolean;
  showProjects: boolean;
}

export interface SiteSeo {
  siteName: string | null;
  defaultTitleSuffix: string;
}

/** One documented slot per photograph. Null means the site draws its branded surface. */
export interface SiteMedia {
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  aboutImageUrl: string | null;
  ogImageUrl: string | null;
}

export interface SiteContentBlock {
  key: string;
  title: string | null;
  bodyHtml: string | null;
}

export interface SiteBootstrap {
  identity: SiteIdentity;
  contact: SiteContact;
  branding: SiteBranding;
  flags: SiteFlags;
  seo: SiteSeo;
  media: SiteMedia;
  content: SiteContentBlock[];
  /** The languages the database can actually serve. English only appears once rows exist. */
  availableLocales?: string[];
}

export interface ReferenceData {
  propertyTypes: { id: number; code: string; labelAr: string }[];
  locations: { id: number; parentId: number | null; kind: string; nameAr: string; nameEn: string | null }[];
  finishing: { code: string; labelAr: string }[];
  amenities: string[];
  priceBounds: { min: number | null; max: number | null };
}
