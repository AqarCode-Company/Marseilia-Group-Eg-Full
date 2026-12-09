/** The public listing shapes. They mirror the API records in Marseilia.Application one to one. */

export type ListingType = 'sale' | 'rent';
export type PropertyStatus = 'draft' | 'available' | 'reserved' | 'sold' | 'rented' | 'withdrawn';

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PropertySummary {
  id: number;
  referenceCode: string;
  slug: string;
  titleAr: string;
  propertyType: string;
  listingType: ListingType;
  price: number | null;
  priceOnRequest: boolean;
  currency: string;
  locationNameAr: string | null;
  areaSqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floor: number | null;
  finishing: string;
  status: PropertyStatus;
  primaryImageUrl: string | null;
  publishedAt: string | null;
}

export interface PropertyLocation {
  id: number;
  nameAr: string;
  parentNameAr: string | null;
}

export interface PropertyMedia {
  url: string;
  width: number | null;
  height: number | null;
  alt: string | null;
  isPrimary: boolean;
}

export interface PropertyMap {
  latitude: number | null;
  longitude: number | null;
  precision: string;
}

export interface PropertyDetail extends Omit<PropertySummary, 'primaryImageUrl' | 'locationNameAr'> {
  descriptionAr: string | null;
  rentPeriod: string | null;
  location: PropertyLocation | null;
  floorsTotal: number | null;
  deliveryStatus: string | null;
  amenities: string[];
  project: { id: number; nameAr: string; slug: string } | null;
  media: PropertyMedia[];
  map: PropertyMap;
  updatedAt: string | null;
  whatsappUrl: string | null;
}

export interface PropertyFilters {
  listingType?: ListingType | null;
  propertyTypes?: string[];
  locationId?: number | null;
  priceMin?: number | null;
  priceMax?: number | null;
  bedroomsMin?: number | null;
  areaMin?: number | null;
  areaMax?: number | null;
  finishing?: string[];
  q?: string | null;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'area_desc' | 'updated';
  page?: number;
  pageSize?: number;
}

export const EMPTY_FILTERS: PropertyFilters = {
  listingType: null,
  propertyTypes: [],
  locationId: null,
  priceMin: null,
  priceMax: null,
  bedroomsMin: null,
  areaMin: null,
  areaMax: null,
  finishing: [],
  q: null,
  sort: 'newest',
  page: 1,
  pageSize: 12,
};
