import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IconComponent } from './icon.component';

/** One row of a select: the value the API wants, and the word the office reads. */
export interface SelectOption {
  /** A code the screen filters by, or a row id it points at. The element renders it as text. */
  readonly value: string | number;
  readonly label: string;
}

let nextId = 0;

/**
 * The product's select: a labelled `<select>` in the shared field shell.
 *
 * The native element is deliberate. On a 320px phone it opens the operating system's own picker,
 * which is the only picker that behaves there, and it brings its keyboard, screen-reader and
 * autofill behaviour with it. What the screens were hand-writing was everything around it: the
 * label bound to the control, the chevron from the icon set, the same border and focus ring as
 * every other field, and the same empty option. That is what this component owns.
 *
 * If the product ever needs a listbox instead, it is this file that changes, not forty templates.
 *
 * Two ways in, and a screen picks one: `[(value)]` for a signal on the page, or `formControlName`
 * for a reactive form, which is what the value accessor below is for.
 */
@Component({
  selector: 'marseilia-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectFieldComponent),
      multi: true,
    },
  ],
  template: `
    <div class="min-w-0">
      @if (label()) {
        <label class="label" [for]="controlId()">{{ label() }}</label>
      }
      <div class="relative">
        <select
          class="field appearance-none pe-10"
          [class.text-sm]="size() === 'sm'"
          [id]="controlId()"
          [disabled]="isDisabled()"
          [attr.aria-label]="label() ? null : ariaLabel()"
          (change)="onSelect($event)"
          (blur)="onTouchedFn()"
        >
          @if (emptyLabel()) {
            <option value="" [selected]="value() === ''">{{ emptyLabel() }}</option>
          }
          @for (option of options(); track option.value) {
            <option [value]="option.value" [selected]="asText(option.value) === value()">
              {{ option.label }}
            </option>
          }
        </select>
        <marseilia-icon
          name="chevron-down"
          size="sm"
          class="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-500"
        />
      </div>
    </div>
  `,
})
export class SelectFieldComponent implements ControlValueAccessor {
  /** The visible label. Omit it only when the screen has no room for one, and pass `ariaLabel`. */
  readonly label = input<string | null>(null);
  /** The accessible name for a select that carries no visible label. */
  readonly ariaLabel = input<string | null>(null);
  readonly options = input.required<readonly SelectOption[]>();
  /** The option that means "no filter", shown first. Its value is always the empty string. */
  readonly emptyLabel = input<string | null>(null);
  /**
   * What the empty option hands to the form. A screen that points at a row id treats "no choice"
   * as 0 or null, not as the empty string, so the blank row can carry that value.
   */
  readonly emptyValue = input<string | number | null>('');
  readonly size = input<'sm' | 'md'>('md');
  readonly disabled = input(false);
  readonly id = input<string | null>(null);

  readonly value = model<string>('');

  private readonly formDisabled = signal(false);
  private readonly generatedId = `marseilia-select-${nextId++}`;

  readonly controlId = computed(() => this.id() ?? this.generatedId);
  /** The element reports a value as text; an option's value may be a row id. */
  readonly asText = (value: string | number) => String(value);
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  onTouchedFn: () => void = () => {};
  private onChangeFn: (value: string | number | null) => void = () => {};

  onSelect(event: Event): void {
    const raw = (event.target as HTMLSelectElement).value;
    if (raw === '') {
      this.value.set('');
      this.onChangeFn(this.emptyValue());
      return;
    }
    const option = this.options().find((row) => String(row.value) === raw);
    const value = option ? option.value : raw;
    this.value.set(String(value));
    this.onChangeFn(value);
  }

  writeValue(value: string | number | null): void {
    this.value.set(value === null || value === undefined ? '' : String(value));
  }

  registerOnChange(fn: (value: string | number | null) => void): void {
    this.onChangeFn = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}
