/**
 * A project as the catalogue page shows it. Both languages arrive together: the API does not
 * know which language the page is in, and a compound name is not always translatable one to one.
 */
export interface ProjectSummary {
  slug: string;
  nameAr: string;
  nameEn: string | null;
  /** First sentence of the project's own description, per language: what a card shows. */
  excerptAr: string | null;
  excerptEn: string | null;
  locationNameAr: string | null;
  locationNameEn: string | null;
  developerNameAr: string | null;
  developerNameEn: string | null;
  deliveryDate: string | null;
  /** planned, under_construction or ready. Never unverified: such a project cannot be published. */
  status: string;
}

export interface ProjectDetail extends ProjectSummary {
  descriptionAr: string | null;
  descriptionEn: string | null;
}
