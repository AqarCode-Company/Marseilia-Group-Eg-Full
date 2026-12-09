/**
 * The office's own words for a project's stage. A code the office has not defined renders as
 * nothing rather than as a raw "under_construction" on the page.
 */
export const PROJECT_STATUS_LABELS: Record<string, string> = {
  planned: 'قيد التخطيط',
  under_construction: 'تحت الإنشاء',
  ready: 'جاهز للتسليم',
};

export function projectStatusLabel(code: string | null | undefined, t: (source: string) => string): string {
  if (!code) return '';
  const label = PROJECT_STATUS_LABELS[code];
  return label ? t(label) : '';
}
