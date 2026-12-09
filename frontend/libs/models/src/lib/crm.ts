export type LeadStage =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'viewing'
  | 'negotiating'
  | 'won'
  | 'lost';

export type InquiryKind = 'property_enquiry' | 'sell_request' | 'rent_request' | 'general';

export interface CreateInquiryRequest {
  kind: InquiryKind;
  propertyReference?: string | null;
  fullName?: string | null;
  phone: string;
  email?: string | null;
  message?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  bedroomsWanted?: number | null;
  source?: string;
  sourceDetail?: string | null;
  consent: boolean;
  consentVersion?: string;
  honeypot?: string | null;
  formRenderedAt?: string | null;
}

export interface CreateInquiryResponse {
  inquiryReference: string;
  leadReference: string | null;
  expectedResponseAr: string;
  isDuplicate: boolean;
}

export interface LeadSummary {
  id: number;
  reference: string;
  contactName: string;
  phone: string;
  stage: LeadStage;
  source: string;
  propertyReference: string | null;
  nextActionAt: string | null;
  nextActionType: string | null;
  createdAt: string;
  assignedAgentName: string | null;
}

export const STAGE_LABELS: Record<LeadStage, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  qualified: 'مؤهل',
  viewing: 'معاينة',
  negotiating: 'تفاوض',
  won: 'تم البيع',
  lost: 'مغلق',
};
