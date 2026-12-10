import { ChangeDetectionStrategy, Component, ElementRef, inject, input, model } from '@angular/core';

/** One tab: the value the screen switches on, and the word on the tab. */
export interface TabOption {
  readonly value: string;
  readonly label: string;
}

/**
 * The product's tabs: a tablist that behaves like one.
 *
 * A tablist is not a row of buttons. The arrow keys move between tabs, only the selected tab is in
 * the tab order, and the selection is announced as `aria-selected`. The auth modal had two buttons
 * with `role="tab"` and none of that, which is why this exists rather than a third copy of the same
 * markup.
 *
 * The panel stays with the screen: it renders whatever the active value says, so a tab can hold a
 * form, a list, or nothing at all.
 */
@Component({
  selector: 'marseilia-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-wrap gap-1 rounded-sm bg-ink-50 p-1"
      role="tablist"
      tabindex="-1"
      [attr.aria-label]="ariaLabel()"
      (keydown)="onKeydown($event)"
    >
      @for (tab of tabs(); track tab.value) {
        <button
          type="button"
          class="flex-1 rounded-sm px-3 py-2 text-sm font-semibold transition"
          [class]="tab.value === active() ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-600'"
          role="tab"
          [attr.aria-selected]="tab.value === active()"
          [attr.tabindex]="tab.value === active() ? 0 : -1"
          (click)="select(tab.value)"
        >
          {{ tab.label }}
        </button>
      }
    </div>
  `,
})
export class TabsComponent {
  readonly tabs = input.required<readonly TabOption[]>();
  readonly active = model.required<string>();
  readonly ariaLabel = input<string | null>(null);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  select(value: string): void {
    this.active.set(value);
  }

  onKeydown(event: KeyboardEvent): void {
    const tabs = this.tabs();
    const index = tabs.findIndex((tab) => tab.value === this.active());
    if (index === -1) return;

    const last = tabs.length - 1;
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + tabs.length) % tabs.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (next === null) return;

    event.preventDefault();
    this.active.set(tabs[next].value);
    const buttons = this.host.nativeElement.querySelectorAll<HTMLElement>('[role="tab"]');
    buttons[next]?.focus();
  }
}
