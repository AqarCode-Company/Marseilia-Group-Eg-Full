/** A location or a developer as the editor's pickers need it. */
export interface NamedOption {
  id: number;
  nameAr: string;
  nameEn: string | null;
}

/**
 * One project as /api/v1/admin/projects answers it: the row plus the two names it points at, so
 * the editor shows a place rather than a foreign key. No media, on purpose: what may be shown of
 * the group's projects is not settled.
 */
export interface ProjectAdminRow {
  id: number;
  slug: string;
  nameAr: string;
  nameEn: string | null;
  descriptionAr: string | null;
  descriptionEn: string | null;
  locationId: number | null;
  locationNameAr: string | null;
  locationNameEn: string | null;
  developerId: number | null;
  developerNameAr: string | null;
  developerNameEn: string | null;
  deliveryDate: string | null;
  status: string;
  verificationStatus: string;
  isPublished: boolean;
}

export interface ProjectAdminCreate {
  slug: string;
  nameAr: string;
  nameEn: string | null;
  descriptionAr: string | null;
  descriptionEn: string | null;
  locationId: number | null;
  developerId: number | null;
  deliveryDate: string | null;
  status: string;
  verificationStatus: string;
}

export interface ProjectAdminUpdate extends Omit<ProjectAdminCreate, 'slug'> {
  id: number;
}

export interface ProjectOptions {
  locations: NamedOption[];
  developers: NamedOption[];
}
