import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  signal,
} from '@angular/core';

/**
 * One dropdown for the whole product: filters, sort controls and form pickers all use this
 * instead of a native `<select>`, so the panel, the chevron and the keyboard behaviour are the
 * same everywhere and follow the palette.
 *
 * Any click inside the panel counts as an action, so the panel closes after the projected item's
 * own handler has run.
 */
@Component({
  selector: 'marseilia-dropdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative inline-block">
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink-800 transition-colors hover:border-accent-400"
        [attr.aria-expanded]="open()"
        aria-haspopup="true"
        (click)="toggle()"
      >
        <span class="truncate">{{ label() }}</span>
        <svg
          class="size-4 text-accent-600 transition-transform duration-200"
          [class.rotate-180]="open()"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          aria-hidden="true"
        >
          <path d="M6 9.5l6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      @if (open()) {
        <div
          class="modal-panel absolute end-0 z-40 mt-2 min-w-48 rounded-md border border-line bg-white p-1.5 shadow-xl"
          role="menu"
          [attr.aria-label]="label()"
          (click)="onPanelClick()"
        >
          <ng-content />
        </div>
      }
    </div>
  `,
})
export class DropdownComponent {
  readonly label = input.required<string>();
  readonly open = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  toggle(): void {
    this.open.update((value) => !value);
  }

  close(): void {
    this.open.set(false);
  }

  onPanelClick(): void {
    setTimeout(() => this.close());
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
}
