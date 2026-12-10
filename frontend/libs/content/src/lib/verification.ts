import { VerificationStatus } from '@marseilia/models';

/**
 * The identity is Probable, not Confirmed. Everything the site shows about the company
 * passes through here, so hiding an unconfirmed fact is a rule, not a habit in a template.
 */
export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  Confirmed: 'مؤكد',
  Probable: 'مرجح',
  Observed: 'مرصود',
  Unverified: 'غير مؤكد',
};

/**
 * The same states, written to follow «البيانات»: the badge says «البيانات مؤكدة», not «بيانات
 * مؤكد». Keeping the phrases whole also keeps the English natural instead of glued together from
 * two translated fragments.
 */
export const VERIFICATION_PHRASES: Record<VerificationStatus, string> = {
  Confirmed: 'البيانات مؤكدة',
  Probable: 'البيانات مرجحة',
  Observed: 'البيانات مرصودة',
  Unverified: 'البيانات غير مؤكدة',
};

export function isPublishable(status: VerificationStatus | null | undefined): boolean {
  return status === 'Confirmed' || status === 'Probable';
}

export function verificationHint(status: VerificationStatus | null | undefined): string | null {
  switch (status) {
    case 'Confirmed':
      return null;
    case 'Probable':
      return 'بيانات متطابقة من أكتر من مصدر عام، وفي انتظار تأكيد المالك.';
    case 'Observed':
      return 'مرصودة من مصدر عام واحد.';
    default:
      return 'غير مؤكدة، ولا تُنشر قبل التأكيد.';
  }
}
