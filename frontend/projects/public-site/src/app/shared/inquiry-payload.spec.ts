import { describe, expect, it } from 'vitest';
import { CONSENT_VERSION, INQUIRY_KINDS, OWNER_REQUEST_KIND, requestKind } from './inquiry-payload';

/**
 * These four values are the contract with CreateInquiryRequestValidator. The backend test of the
 * same name runs the payloads through the real validator; this one stops a page inventing a name
 * that the API has never heard of, which is what broke every public form.
 */
describe('the public inquiry contract', () => {
  it('uses exactly the four kinds the API accepts', () => {
    expect([...INQUIRY_KINDS]).toEqual([
      'property_enquiry',
      'buyer_request',
      'owner_request',
      'contact_message',
    ]);
  });

  it('asks for a specific property when the visitor came from a listing, and a message otherwise', () => {
    expect(requestKind('MLH-0142')).toBe('property_enquiry');
    expect(requestKind(null)).toBe('contact_message');
    expect(INQUIRY_KINDS).toContain(requestKind('MLH-0142'));
    expect(INQUIRY_KINDS).toContain(requestKind(null));
  });

  it('offers a property as an owner request, which is a kind the API knows', () => {
    expect(OWNER_REQUEST_KIND).toBe('owner_request');
    expect(INQUIRY_KINDS).toContain(OWNER_REQUEST_KIND);
  });

  it('sends a consent version, because the API refuses an inquiry without one', () => {
    expect(CONSENT_VERSION.trim().length).toBeGreaterThan(0);
  });
});
