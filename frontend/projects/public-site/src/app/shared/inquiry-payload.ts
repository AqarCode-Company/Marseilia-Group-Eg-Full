/**
 * The part of the public inquiry contract the browser has to get right.
 *
 * The server owns the rules (CreateInquiryRequestValidator); this file exists so the two forms
 * cannot each invent their own names for the same thing, which is how they came to send kinds the
 * API refuses and a consent version it never received. The spec beside it pins these values, and a
 * backend test runs the same payloads through the real validator.
 */
import type { InquiryKind } from '@marseilia/models';

export type { InquiryKind };

/** Exactly the four the validator accepts. */
export const INQUIRY_KINDS: readonly InquiryKind[] = [
  'property_enquiry',
  'buyer_request',
  'owner_request',
  'contact_message',
];

/** The consent wording the visitor is agreeing to. Sent with every inquiry, never inferred. */
export const CONSENT_VERSION = 'ar-v1';

/** A request for a specific property when the visitor came from a listing, a general message otherwise. */
export function requestKind(reference: string | null): InquiryKind {
  return reference ? 'property_enquiry' : 'contact_message';
}

/** The owner offering a property, from /sell-or-rent. */
export const OWNER_REQUEST_KIND: InquiryKind = 'owner_request';
