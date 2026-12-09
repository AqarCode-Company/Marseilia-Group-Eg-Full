export type VerificationStatus = 'Confirmed' | 'Probable' | 'Observed' | 'Unverified';

export interface SiteIdentity {
  tradingNameAr: string | null;
  tradingNameEn: string | null;
  cityAr: string;
  verificationStatus: VerificationStatus;
  identityConfirmed: boolean;
}

export interface SiteContact {
  phoneMobile: string | null;
  phoneLandline: string | null;
  whatsapp: string | null;
  addressAr: string | null;
  latitude: number | null;
  longitude: number | null;
  hours: string | null;
}

export interface SiteBranding {
  logoUrl: string | null;
  primaryColor: string;
  inkColor: string;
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

export interface SiteBootstrap {
  identity: SiteIdentity;
  contact: SiteContact;
  branding: SiteBranding;
  flags: SiteFlags;
  seo: SiteSeo;
}

export interface ReferenceData {
  propertyTypes: { id: number; code: string; labelAr: string }[];
  locations: { id: number; parentId: number | null; kind: string; nameAr: string; nameEn: string | null }[];
  finishing: { code: string; labelAr: string }[];
  amenities: string[];
  priceBounds: { min: number | null; max: number | null };
}
