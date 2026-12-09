/** Dashboard shapes. They mirror the Application DTOs one to one. */

export interface AdminPropertyListItem {
  id: number;
  referenceCode: string;
  titleAr: string;
  propertyTypeCode: string;
  listingType: string;
  status: string;
  price: number | null;
  priceOnRequest: boolean;
  locationNameAr: string | null;
  mediaCount: number;
  primaryImageUrl: string | null;
  assignedAgentName: string | null;
  updatedAtUtc: string;

  /** Filled by GET /admin/properties/{id}: what the editor writes back. */
  locationId: number;
  titleEn: string | null;
  descriptionAr: string | null;
  addressText: string | null;
  areaSqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floor: number | null;
  floorsTotal: number | null;
  finishing: string;
  deliveryStatus: string | null;
  rentPeriod: string | null;
  latitude: number | null;
  longitude: number | null;
  projectId: number | null;
  assignedAgentId: number | null;
  /** The amenity codes the listing carries, as the write forms send them. */
  amenities: string[];
  ownerContactName: string | null;
  ownerContactPhone: string | null;
  rowVersion: string;
}

/** An amenity a listing can carry: the code the API accepts and the label a person reads. */
export interface AmenityOption {
  code: string;
  labelAr: string;
}

export interface AgentOption {
  id: number;
  displayNameAr: string;
}

export interface CreateLeadPayload {
  fullName: string;
  phone: string;
  email?: string | null;
  intent: string;
  source?: string | null;
  sourceDetail?: string | null;
  propertyId?: number | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  bedroomsWanted?: number | null;
  requirements?: string | null;
  assignedAgentId?: number | null;
}

export interface LogActivityPayload {
  kind: string;
  direction?: string | null;
  body: string;
  occurredAtUtc?: string | null;
}

export interface ChangeStagePayload {
  stage: string;
  lostReason?: string | null;
  note?: string | null;
}

export interface CreateTaskPayload {
  leadId?: number | null;
  propertyId?: number | null;
  assignedAgentId: number;
  type: string;
  title: string;
  dueAtUtc: string;
}

export interface ScheduleViewingPayload {
  leadId: number;
  propertyId: number;
  scheduledAtUtc: string;
  agentId: number;
}

export interface PropertyMediaItem {
  id: number;
  url: string;
  altAr: string | null;
  sortOrder: number;
  isPrimary: boolean;
  width: number | null;
  height: number | null;
}

export interface LeadListItem {
  id: number;
  reference: string;
  contactName: string;
  phone: string;
  stage: string;
  intent: string;
  source: string;
  propertyReference: string | null;
  nextActionAtUtc: string | null;
  nextActionType: string | null;
  assignedAgentName: string | null;
  createdAtUtc: string;
}

export interface LeadActivityItem {
  id: number;
  kind: string;
  direction: string | null;
  body: string | null;
  occurredAtUtc: string;
}

export interface LeadTaskItem {
  id: number;
  type: string;
  title: string;
  dueAtUtc: string;
  status: string;
}

export interface LeadDetail extends LeadListItem {
  propertyId: number | null;
  /** Echoed back as If-Match when the stage changes, so two edits cannot silently collide. */
  rowVersion: string;
  email: string | null;
  sourceDetail: string | null;
  requirements: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  bedroomsWanted: number | null;
  firstResponseAtUtc: string | null;
  consentRecorded: boolean;
  activities: LeadActivityItem[];
  openTasks: LeadTaskItem[];
}

export interface FollowUpItem {
  /** The task row: complete and snooze act on this id, not on the lead. */
  taskId: number;
  leadId: number;
  contactName: string;
  phone: string;
  stage: string;
  dueAtUtc: string;
  taskType: string | null;
  taskTitle: string | null;
  assignedAgentName: string | null;
  isOverdue: boolean;
}

export interface InquiryListItem {
  id: number;
  publicReference: string;
  kind: string;
  fullName: string | null;
  phone: string | null;
  message: string | null;
  propertyReference: string | null;
  status: string;
  leadId: number | null;
  consentRecorded: boolean;
  createdAtUtc: string;
}

export interface StageCount {
  stage: string;
  count: number;
}

export interface AgentPerformance {
  agentName: string;
  openLeads: number;
  wonDeals: number;
  overdueTasks: number;
}

export interface StaleListing {
  propertyId: number;
  referenceCode: string;
  titleAr: string;
  daysListed: number;
  mediaCount: number;
}

export interface StreetPricing {
  locationNameAr: string;
  closedDeals: number;
  averagePricePerSqm: number;
}

export interface ConversionFunnel {
  inquiries: number;
  leads: number;
  viewings: number;
  dealsWon: number;
}

export interface ReportsResponse {
  pipeline: StageCount[];
  agents: AgentPerformance[];
  staleListings: StaleListing[];
  streetPricing: StreetPricing[];
  funnel: ConversionFunnel;
  generatedAtUtc: string;
}

/** One row of GET /admin/properties/{id}/price-history. */
export interface PriceChangeItem {
  changedAt: string;
  oldPrice: number | null;
  newPrice: number | null;
  oldStatus: string | null;
  newStatus: string | null;
  note: string | null;
  changedByUserId: number | null;
  /** The name behind the id, or null when the user is gone. */
  changedByUserName: string | null;
}

export interface ChangePropertyStatusPayload {
  status: string;
  price?: number | null;
  note?: string | null;
}

/** The statuses the API accepts, with the Arabic the office uses for them. */
export const PROPERTY_STATUS_LABELS: Record<string, string> = {
  draft: 'مسودة',
  available: 'متاح',
  reserved: 'محجوز',
  sold: 'تم البيع',
  rented: 'تم الإيجار',
  withdrawn: 'مسحوب',
};

export const LISTING_TYPE_LABELS: Record<string, string> = {
  sale: 'بيع',
  rent: 'إيجار',
};

export const FINISHING_LABELS: Record<string, string> = {
  unknown: 'غير محدد',
  super_lux: 'سوبر لوكس',
  lux: 'لوكس',
  semi_finished: 'نصف تشطيب',
  finished: 'تشطيب كامل',
  core_shell: 'على الطوب',
};

/** A news story as the office manages it, drafts included. */
export interface AdminNewsListItem {
  id: number;
  slug: string;
  titleAr: string;
  titleEn: string | null;
  excerptAr: string | null;
  sourceUrl: string | null;
  publishedAtUtc: string;
  isPublished: boolean;
  sortOrder: number;
  verificationStatus: string;
  updatedAtUtc: string;
  rowVersion: string;
}

/** The whole story as the editor loads it, body included. */
export interface AdminNewsDetail {
  id: number;
  slug: string;
  titleAr: string;
  titleEn: string | null;
  excerptAr: string | null;
  bodyAr: string | null;
  heroImageUrl: string | null;
  sourceUrl: string | null;
  publishedAtUtc: string | null;
  isPublished: boolean;
  sortOrder: number;
  verificationStatus: string;
  rowVersion: string;
  createdAtUtc: string;
  createdByName: string | null;
  updatedAtUtc: string;
  updatedByName: string | null;
}

/** What the office types for a news story. */
export interface SaveNewsPayload {
  slug: string;
  titleAr: string;
  titleEn: string | null;
  excerptAr: string | null;
  bodyAr: string | null;
  heroImageUrl: string | null;
  sourceUrl: string;
  publishedAtUtc: string | null;
  sortOrder: number;
  verificationStatus: string;
  rowVersion: string | null;
}

/** One item in the achievements section as the office manages it, drafts included. */
export interface AdminAchievement {
  id: number;
  slug: string;
  nameAr: string;
  nameEn: string | null;
  kind: string;
  locationLineAr: string | null;
  descriptionAr: string | null;
  sourceUrl: string | null;
  imageUrl: string | null;
  imageRightsNote: string | null;
  sortOrder: number;
  isPublished: boolean;
  verificationStatus: string;
  lastVerifiedAtUtc: string | null;
  updatedAtUtc: string;
  rowVersion: string;
  /** The project page this item is, when the office linked one. */
  projectId: number | null;
  projectNameAr: string | null;
}

/** What the office types for an achievement. */
export interface SaveAchievementPayload {
  slug: string;
  nameAr: string;
  nameEn: string | null;
  kind: string;
  locationLineAr: string | null;
  descriptionAr: string | null;
  sourceUrl: string | null;
  imageUrl: string | null;
  imageRightsNote: string | null;
  sortOrder: number;
  verificationStatus: string;
  rowVersion: string | null;
  projectId: number | null;
}

/** The item kinds the section publishes, in the codes the API reads. */
export const ACHIEVEMENT_KIND_LABELS: Record<string, string> = {
  project: 'مشروع',
  mall: 'مول',
  brand: 'علامة',
  other: 'أخرى',
};
