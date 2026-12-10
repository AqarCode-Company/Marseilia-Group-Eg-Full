import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * The four tones the token set actually has. A badge that needs a fifth tone is a design
 * decision, not a component one, so the type refuses it.
 */
export type StatusTone = 'success' | 'warning' | 'neutral' | 'danger';

const TONE_CLASSES: Record<StatusTone, string> = {
  success: 'bg-success-50 text-success-600',
  warning: 'bg-warning-50 text-warning-700',
  neutral: 'bg-ink-100 text-ink-600',
  danger: 'bg-danger-50 text-danger-700',
};

interface StatusLook {
  ar: string;
  tone: StatusTone;
}

/**
 * How a row's own status is written and coloured, in one place.
 *
 * Four dashboard screens and the content page each kept a copy of this map, and they had already
 * drifted: one of them called Observed «ملاحظ» and the shared one calls it «مرصود». The wording
 * lives here now, with the tone beside it, so a new status is one edit and the same word
 * everywhere.
 */
const VERIFICATION: Record<string, StatusLook> = {
  Confirmed: { ar: 'مؤكد', tone: 'success' },
  Probable: { ar: 'مرجح', tone: 'warning' },
  Possible: { ar: 'محتمل', tone: 'warning' },
  Observed: { ar: 'مرصود', tone: 'warning' },
  Unverified: { ar: 'غير مؤكد', tone: 'neutral' },
  NotPublished: { ar: 'مش بيتنشر', tone: 'neutral' },
};

const PROJECT: Record<string, StatusLook> = {
  planned: { ar: 'مخطط', tone: 'neutral' },
  under_construction: { ar: 'تحت الإنشاء', tone: 'warning' },
  ready: { ar: 'جاهز', tone: 'success' },
  unverified: { ar: 'غير مؤكد', tone: 'neutral' },
};

/** A code the table does not know is named in Arabic in the neutral tone. Printing the code would
 * put an English token in an Arabic screen, and the office cannot act on it; «غير معروف» says the
 * same thing and is still visibly not a real state. */
function look(table: Record<string, StatusLook>, code: string | null | undefined): StatusLook {
  if (!code) return { ar: '—', tone: 'neutral' };
  return table[code] ?? { ar: 'غير معروف', tone: 'neutral' };
}

export function verificationLabel(code: string | null | undefined): string {
  return look(VERIFICATION, code).ar;
}

export function verificationTone(code: string | null | undefined): StatusTone {
  return look(VERIFICATION, code).tone;
}

export function projectStatusLabel(code: string | null | undefined): string {
  return look(PROJECT, code).ar;
}

export function projectStatusTone(code: string | null | undefined): StatusTone {
  return look(PROJECT, code).tone;
}

/**
 * A status, as a badge. The label and the tone are inputs, so the component owns the markup and
 * the palette while the page owns the vocabulary: the public site passes an English label when
 * the visitor reads English, and nothing here has to know which language the page is in.
 */
@Component({
  selector: 'marseilia-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="toneClass()" [attr.title]="title() || null">{{
    label()
  }}</span>`,
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<StatusTone>('neutral');
  /** What the short label leaves out, shown on hover and read out by a screen reader. */
  readonly title = input<string>('');

  readonly toneClass = computed(() => TONE_CLASSES[this.tone()] ?? TONE_CLASSES.neutral);
}
