import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The modal the product shares: a panel over a dimmed page that keeps the page behind it still.
 *
 * Three things every hand-written modal in this codebase got wrong or forgot, and this one owns:
 * the page behind cannot scroll while it is open, Tab cycles inside the panel instead of walking
 * out into the page, and closing puts focus back on whatever opened it. Escape and a click on the
 * dimmed area both close it.
 *
 * It renders nothing at all when closed, so a screen can bind `[open]` and forget about it.
 */
@Component({
  selector: 'marseilia-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-50 flex" [class]="overlayClass()">
        <div class="absolute inset-0" [class]="backdropClass()" aria-hidden="true" (click)="requestClose()"></div>
        <div
          #panel
          class="relative w-full"
          [class]="panelClass()"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          [attr.aria-label]="title() ?? ariaLabel()"
          (keydown)="onKeydown($event)"
        >
          @if (title()) {
            <h2 class="mb-4 font-display text-lg font-bold text-ink-900">{{ title() }}</h2>
          }
          <ng-content />
        </div>
      </div>
    }
  `,
})
export class DialogComponent implements OnDestroy {
  readonly open = input(false);
  /** A visible heading. When a screen already renders its own heading, pass `ariaLabel` instead. */
  readonly title = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);
  readonly closeOnEscape = input(true);
  /** The dimmed area behind the panel. The public site brings its own colour and blur. */
  readonly backdropClass = input('bg-ink-900/40');
  /** The panel itself: width, padding, radius, shadow. */
  readonly panelClass = input('max-w-lg rounded-sm bg-white p-5 shadow-lg');
  /** The full-screen layer: where the panel sits and how much room it leaves. */
  readonly overlayClass = input('items-start justify-center p-4 pt-20 sm:pt-28');

  readonly closed = output<void>();

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly document = inject(DOCUMENT);
  private restoreTo: HTMLElement | null = null;
  private lockedOverflow: string | null = null;

  constructor() {
    effect(() => {
      if (this.open()) this.attach();
      else this.detach();
    });
  }

  ngOnDestroy(): void {
    this.detach();
  }

  requestClose(): void {
    this.closed.emit();
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.closeOnEscape()) {
      event.preventDefault();
      this.requestClose();
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = this.focusable();
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = this.document.activeElement;

    if (event.shiftKey && (active === first || active === this.panel()?.nativeElement)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private focusable(): HTMLElement[] {
    const panel = this.panel()?.nativeElement;
    if (!panel) return [];
    return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (element) => !element.hasAttribute('hidden'),
    );
  }

  private attach(): void {
    this.restoreTo = this.document.activeElement as HTMLElement | null;
    const body = this.document.body;
    this.lockedOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    // The panel exists only after this render, so the focus lands on the next microtask.
    queueMicrotask(() => {
      const panel = this.panel()?.nativeElement;
      if (!panel) return;
      const [first] = this.focusable();
      (first ?? panel).focus();
    });
  }

  private detach(): void {
    if (this.lockedOverflow === null) return;
    this.document.body.style.overflow = this.lockedOverflow;
    this.lockedOverflow = null;
    this.restoreTo?.focus();
    this.restoreTo = null;
  }
}
