import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  forwardRef,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * The body editor for a content block: four buttons over a surface the owner types into.
 *
 * The value it holds is HTML, because the public pages render HTML and must not change. What it
 * shows is the formatted result, not the markup - editing a paragraph should not mean reading
 * `<p>` and `<strong>`. The «عرض الكود» toggle opens the source for anyone who needs it; both
 * surfaces write to the same value, so they cannot drift.
 *
 * The toolbar leans on `document.execCommand`. It is deprecated on paper and implemented in every
 * browser we target, which is the trade we took rather than shipping a 50-200 kB editor for four
 * buttons. It is confined to `run()` below: replacing it with selection and range code later does
 * not touch a single screen.
 *
 * Nothing here sanitises. The page sanitises on save, so both surfaces and any future caller go
 * through the same allowlist.
 */
@Component({
  selector: 'marseilia-rich-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => RichTextComponent),
      multi: true,
    },
  ],
  template: `
    <div class="rounded-sm border border-ink-200 bg-white">
      <div class="flex flex-wrap items-center gap-1 border-b border-ink-200 p-1">
        @for (action of actions; track action.command + (action.value ?? '')) {
          <button
            type="button"
            class="rounded-sm px-2 py-1 text-xs font-semibold text-ink-700 hover:bg-ink-50"
            [attr.aria-label]="action.label"
            [attr.title]="action.label"
            (click)="run(action.command, action.value)"
          >
            {{ action.label }}
          </button>
        }
        <button
          type="button"
          class="ms-auto rounded-sm px-2 py-1 text-xs text-ink-600 underline"
          (click)="toggleSource()"
        >
          {{ showSource() ? 'رجوع للمحرر' : 'عرض الكود' }}
        </button>
      </div>

      @if (showSource()) {
        <textarea
          class="field w-full border-0 font-mono text-xs"
          [attr.dir]="textDir()"
          rows="6"
          [value]="value()"
          (input)="onSource($event)"
          aria-label="كود البلوك"
        ></textarea>
      } @else {
        <div
          #surface
          class="min-h-24 p-3 text-sm leading-7 text-ink-800 focus:outline-none"
          contenteditable="true"
          role="textbox"
          aria-multiline="true"
          [attr.dir]="textDir()"
          (input)="onInput()"
          (blur)="onTouchedFn()"
        ></div>
      }
    </div>
  `,
})
export class RichTextComponent implements ControlValueAccessor {
  readonly value = model<string>('');
  readonly showSource = signal(false);
  /** English blocks are edited left to right; the surface follows the row's language. */
  readonly textDir = input<'rtl' | 'ltr'>('rtl');

  readonly actions = [
    { command: 'bold', value: undefined, label: 'عريض' },
    { command: 'formatBlock', value: 'h3', label: 'عنوان' },
    { command: 'insertUnorderedList', value: undefined, label: 'قائمة' },
    { command: 'formatBlock', value: 'p', label: 'فقرة' },
  ] as const;

  private readonly surface = viewChild<ElementRef<HTMLElement>>('surface');

  constructor() {
    // The surface only exists once the view is rendered, and a form can write the value before
    // that. The guard means typing never rewrites the node it is typing into.
    effect(() => {
      const surface = this.surface()?.nativeElement;
      if (!surface) return;
      const next = this.value();
      if (surface.innerHTML !== next) surface.innerHTML = next;
    });
  }

  onTouchedFn: () => void = () => {};
  private onChangeFn: (value: string) => void = () => {};

  run(command: string, value?: string): void {
    const surface = this.surface()?.nativeElement;
    if (!surface) return;
    surface.focus();
    // The one deprecated call in the design system, deliberately confined to this method.
    if (typeof document.execCommand === 'function') {
      document.execCommand(command, false, value);
    }
    this.onInput();
  }

  toggleSource(): void {
    this.showSource.set(!this.showSource());
  }

  onInput(): void {
    const html = this.surface()?.nativeElement.innerHTML ?? '';
    this.value.set(html);
    this.onChangeFn(html);
  }

  onSource(event: Event): void {
    const html = (event.target as HTMLTextAreaElement).value;
    this.value.set(html);
    this.onChangeFn(html);
  }

  writeValue(value: string | null): void {
    const next = value ?? '';
    this.value.set(next);

  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChangeFn = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    const surface = this.surface()?.nativeElement;
    if (!surface) return;
    surface.setAttribute('contenteditable', isDisabled ? 'false' : 'true');
  }
}
