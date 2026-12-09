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
  rentPeriod: string | null;
  latitude: number | null;
  longitude: number | null;
  projectId: number | null;
  rowVersion: string;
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
