import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  dashboardLanguage,
  dateFormatHint,
  formatDateForDisplay,
  parseDateInput,
} from '../core/date-field';

/**
 * A date and time field for the dashboard.
 *
 * A native `<input type="datetime-local">` draws the browser's own placeholder in the browser's
 * language, and no page can style or translate that text. So the field is a plain text input whose
 * order and wording come from the dashboard's language, and the control still hands the form the
 * same ISO string the API already expects.
 *
 * The date half is not parsed here: it goes through core/date-field.ts, so the dashboard has one
 * answer to what "30/06/2027" means. What this file adds is the hour and minute after it.
 */
@Component({
  selector: 'marseilia-date-time',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DateTimeFieldComponent),
      multi: true,
    },
  ],
  template: `
    <input
      class="field numeric"
      dir="ltr"
      inputmode="numeric"
      autocomplete="off"
      [attr.placeholder]="shape()"
      [attr.id]="fieldId() || null"
      [value]="text()"
      [disabled]="disabled()"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [attr.aria-describedby]="hint"
      (input)="onInput($event)"
      (blur)="onBlur()"
    />
    @if (invalid()) {
      <p class="mt-1 text-xs text-danger-700" [attr.id]="hint">{{ invalidMessage() }}</p>
    } @else {
      <p class="mt-1 text-xs text-ink-500" [attr.id]="hint">{{ hintMessage() }}</p>
    }
  `,
})
export class DateTimeFieldComponent implements ControlValueAccessor {
  /** Set this so a <label for="..."> on the page still points at the input. */
  readonly fieldId = input<string>('');

  readonly text = signal('');
  readonly invalid = signal(false);
  readonly disabled = signal(false);

  readonly hint = `date-time-hint-${nextHintId++}`;

  private touched = false;
  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  private arabic(): boolean {
    return dashboardLanguage().startsWith('ar');
  }

  /** The shape to type, in the dashboard's own language. */
  shape(): string {
    return `${dateFormatHint()} HH:mm`;
  }

  hintMessage(): string {
    return this.arabic()
      ? `اكتب ${this.shape()}، بالتوقيت المحلي.`
      : `Type ${this.shape()}, local time.`;
  }

  invalidMessage(): string {
    return this.arabic()
      ? `التاريخ أو الوقت مش مفهوم. اكتبه بالشكل ده: ${this.shape()}.`
      : `That date or time is not valid. Write it as ${this.shape()}.`;
  }

  writeValue(value: unknown): void {
    this.text.set(displayValue(value));
    this.invalid.set(false);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  onInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.text.set(raw);
    this.invalid.set(false);
    // An empty field is the form's business (a required validator), not a parse error.
    this.onChange(raw.trim() ? parseDateTimeInput(raw) : null);
  }

  onBlur(): void {
    const raw = this.text().trim();
    if (raw) {
      const iso = parseDateTimeInput(raw);
      this.invalid.set(iso === null);
      // Echo the parsed value back, so "9/12/26 9:5" becomes a predictable "09/12/2026 09:05".
      if (iso) this.text.set(displayValue(iso));
    } else {
      this.invalid.set(false);
    }

    if (!this.touched) {
      this.touched = true;
      this.onTouched();
    }
  }
}

let nextHintId = 1;

const BIDI_MARKS = /[\u200e\u200f\u061c]/g;

const two = (value: number | string) => String(value).padStart(2, '0');

/** Arabic-Indic digits, as typed on an Arabic keypad, before any pattern is matched against them. */
function latinDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));
}

/**
 * What the person typed, as the ISO date and time the API takes, or null when it is not real.
 *
 * The date part is whatever core/date-field.ts accepts, in either the language's order or ISO;
 * this only reads the hour and minute that follow it.
 */
export function parseDateTimeInput(text: string | null | undefined): string | null {
  const cleaned = latinDigits((text ?? '').replace(BIDI_MARKS, '').trim());
  if (!cleaned) return null;

  const time = /(\d{1,2}):(\d{1,2})\s*$/.exec(cleaned);
  const dateText = time ? cleaned.slice(0, time.index) : cleaned;
  const isoDate = parseDateInput(dateText);
  if (!isoDate) return null;

  const hour = time ? Number(time[1]) : 0;
  const minute = time ? Number(time[2]) : 0;
  if (hour > 23 || minute > 59) return null;

  return `${isoDate}T${two(hour)}:${two(minute)}`;
}

/** An ISO date and time as the dashboard shows it: the date in the language's order, then the clock. */
export function displayValue(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return '';

  const match = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(value.trim());
  if (!match) return '';

  const date = formatDateForDisplay(match[1]);
  if (!date) return '';

  return match[2] ? `${date} ${two(match[2])}:${match[3]}` : date;
}
