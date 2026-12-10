/**
 * Exactly the stage codes the API accepts, in order. 'offer' is the fifth stage and it used to be
 * missing here, spelled 'negotiating' instead: a lead the office moved to offer vanished from the
 * pipeline, and choosing the stage from the lead screen sent a code the API refused.
 */
export type LeadStage = 'new' | 'contacted' | 'qualified' | 'viewing' | 'offer' | 'won' | 'lost';

/**
 * Exactly the four kinds CreateInquiryRequestValidator accepts. This used to read
 * 'sell_request' | 'rent_request' | 'general', none of which the API has ever known, and both public
 * forms were written against it.
 */
export type InquiryKind =
  'property_enquiry' | 'buyer_request' | 'owner_request' | 'contact_message';

/** The Arabic label for each inquiry kind. The API sends the code; a table of codes is not Arabic. */
export const INQUIRY_KIND_LABELS: Record<InquiryKind, string> = {
  property_enquiry: 'طلب عقار',
  buyer_request: 'طلب شراء',
  owner_request: 'عرض وحدة',
  contact_message: 'رسالة',
};

/**
 * Kinds as older responses spelled them: the enum's own name, lowercased, with the underscore
 * gone. Kept as aliases so a label never falls back to printing the code at a person.
 */
const INQUIRY_KIND_ALIASES: Record<string, InquiryKind> = {
  propertyenquiry: 'property_enquiry',
  buyerrequest: 'buyer_request',
  ownerrequest: 'owner_request',
  contactmessage: 'contact_message',
};

/** The Arabic label for a kind however the API spelled it. A code the table does not know is
 * named as a request, not printed: the office reads Arabic, and a code on screen is a bug they
 * cannot act on. */
export function inquiryKindLabel(kind: string): string {
  const normalised = (kind ?? '').trim();
  const code =
    INQUIRY_KIND_ALIASES[normalised] ??
    INQUIRY_KIND_ALIASES[normalised.toLowerCase().replace(/[_-]/g, '')] ??
    (normalised as InquiryKind);
  return INQUIRY_KIND_LABELS[code] ?? 'طلب';
}

/** How a task or activity kind is written on a dashboard screen. */
export const TASK_KIND_LABELS: Record<string, string> = {
  call: 'مكالمة',
  whatsapp: 'واتساب',
  meeting: 'مقابلة',
  note: 'ملاحظة',
  viewing: 'معاينة',
  email: 'إيميل',
  document: 'مستند',
  follow_up: 'متابعة',
  system: 'تغيير آلي',
  other: 'أخرى',
};

/** A task kind in Arabic. A code the table does not know is named as an unknown kind, not printed. */
export function taskKindLabel(kind: string | null | undefined): string {
  if (!kind) return '—';
  return TASK_KIND_LABELS[kind] ?? 'نوع غير معروف';
}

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
  offer: 'تفاوض',
  won: 'تم البيع',
  lost: 'مغلق',
};
