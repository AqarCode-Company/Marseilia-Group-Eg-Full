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
