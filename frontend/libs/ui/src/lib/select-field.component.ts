import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  forwardRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IconComponent } from './icon.component';

/** One row of a select: the value the API wants, and the word the office reads. */
export interface SelectOption {
  readonly value: string | number;
  readonly label: string;
}

let nextId = 0;

/**
 * Custom Tailwind-styled accessible select/listbox shared across both apps, matching
 * DropdownComponent so native OS blue highlights and flat browser popups never appear.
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
    <div class="relative min-w-0">
      @if (label()) {
        <label class="label" [for]="controlId()">{{ label() }}</label>
      }
      <div class="relative">
        <button
          type="button"
          role="combobox"
          [id]="controlId()"
          [disabled]="isDisabled()"
          [attr.aria-expanded]="open()"
          aria-haspopup="listbox"
          [attr.aria-label]="label() ? null : ariaLabel()"
          class="flex w-full items-center justify-between gap-2 rounded-xl bg-ink-0 px-4 text-start text-ink-900 ring-1 ring-inset ring-line-strong transition-colors hover:ring-accent-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 disabled:cursor-not-allowed disabled:opacity-50"
          [class]="size() === 'sm' ? 'py-2 text-sm' : 'py-3 text-base'"
          (click)="toggle()"
          (blur)="onBlur()"
        >
          <span class="truncate">{{ selectedLabel() }}</span>
          <marseilia-icon
            name="chevron-down"
            size="sm"
            class="pointer-events-none shrink-0 text-accent-600 transition-transform duration-200"
            [class.rotate-180]="open()"
          />
        </button>

        @if (open()) {
          <div
            role="listbox"
            [attr.aria-label]="label() ?? ariaLabel()"
            class="modal-panel absolute inset-x-0 z-50 mt-1.5 overflow-hidden rounded-2xl border border-line bg-ink-0 shadow-xl"
          >
            <div class="max-h-64 overflow-y-auto p-1.5">
            @if (emptyLabel()) {
              <button
                type="button"
                role="option"
                [attr.aria-selected]="value() === ''"
                class="block w-full rounded-xl px-3 py-2 text-start text-sm transition-colors hover:bg-ink-100 hover:text-ink-900 focus-visible:bg-ink-100 focus-visible:text-ink-900 focus-visible:outline-none"
                [class]="value() === '' ? 'bg-accent-500/15 font-semibold text-accent-700' : 'text-ink-700'"
                (click)="pickEmpty()"
              >
                {{ emptyLabel() }}
              </button>
            }
            @for (option of options(); track option.value) {
              <button
                type="button"
                role="option"
                [attr.aria-selected]="asText(option.value) === value()"
                class="block w-full rounded-xl px-3 py-2 text-start text-sm transition-colors hover:bg-ink-100 hover:text-ink-900 focus-visible:bg-ink-100 focus-visible:text-ink-900 focus-visible:outline-none"
                [class]="asText(option.value) === value() ? 'bg-accent-500/15 font-semibold text-accent-700' : 'text-ink-700'"
                (click)="pick(option)"
              >
                {{ option.label }}
              </button>
            }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class SelectFieldComponent implements ControlValueAccessor {
  readonly label = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);
  readonly options = input.required<readonly SelectOption[]>();
  readonly emptyLabel = input<string | null>(null);
  readonly emptyValue = input<string | number | null>('');
  readonly size = input<'sm' | 'md'>('md');
  readonly disabled = input(false);
  readonly id = input<string | null>(null);

  readonly value = model<string>('');
  readonly open = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formDisabled = signal(false);
  private readonly generatedId = `marseilia-select-${nextId++}`;

  readonly controlId = computed(() => this.id() ?? this.generatedId);
  readonly asText = (value: string | number) => String(value);
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  readonly selectedLabel = computed(() => {
    const current = this.value();
    if (current === '') {
      return this.emptyLabel() ?? '';
    }
    const found = this.options().find((row) => String(row.value) === current);
    return found ? found.label : current;
  });

  onTouchedFn: () => void = () => {};
  private onChangeFn: (value: string | number | null) => void = () => {};

  toggle(): void {
    if (this.isDisabled()) return;
    this.open.update((v) => !v);
  }

  close(): void {
    this.open.set(false);
  }

  onBlur(): void {
    this.onTouchedFn();
  }

  pickEmpty(): void {
    this.value.set('');
    this.onChangeFn(this.emptyValue());
    this.close();
  }

  pick(option: SelectOption): void {
    this.value.set(String(option.value));
    this.onChangeFn(option.value);
    this.close();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    if (!this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  writeValue(value: unknown): void {
    const empty = this.emptyValue();
    const isEmpty =
      value === null || value === undefined || value === '' || (empty !== '' && value === empty);
    this.value.set(isEmpty ? '' : String(value));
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
