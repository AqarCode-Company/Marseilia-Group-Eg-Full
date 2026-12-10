import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DialogComponent } from './dialog.component';

@Component({
  imports: [DialogComponent],
  template: `
    <button type="button" id="opener" (click)="open.set(true)">افتح</button>
    <marseilia-dialog [open]="open()" title="تسجيل الدخول" (closed)="open.set(false)">
      <button type="button" id="first">الأول</button>
      <button type="button" id="second">الثاني</button>
    </marseilia-dialog>
  `,
})
class HostComponent {
  readonly open = signal(false);
}

function render() {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host };
}

describe('marseilia-dialog', () => {
  it('renders nothing at all while it is closed', () => {
    const { host } = render();
    expect(host.querySelector('[role="dialog"]')).toBeNull();
  });

  it('opens as a modal with an accessible name and keeps the page behind still', () => {
    const { fixture, host } = render();
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();

    const dialog = host.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-label')).toBe('تسجيل الدخول');
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('puts focus inside the panel and gives it back to the opener when it closes', async () => {
    const { fixture, host } = render();
    const opener = host.querySelector('#opener') as HTMLElement;
    opener.focus();

    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    await Promise.resolve();
    expect(document.activeElement?.id).toBe('first');

    fixture.componentInstance.open.set(false);
    fixture.detectChanges();
    expect(document.activeElement?.id).toBe('opener');
    expect(document.body.style.overflow).toBe('');
  });

  it('closes on Escape and on a click outside the panel', () => {
    const { fixture, host } = render();
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();

    const dialog = host.querySelector('[role="dialog"]') as HTMLElement;
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.open()).toBe(false);

    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    const backdrop = host.querySelector('[aria-hidden="true"]') as HTMLElement;
    backdrop.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('keeps Tab inside the panel, wrapping at both ends', () => {
    const { fixture, host } = render();
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();

    const dialog = host.querySelector('[role="dialog"]') as HTMLElement;
    const first = host.querySelector('#first') as HTMLElement;
    const second = host.querySelector('#second') as HTMLElement;

    second.focus();
    const forward = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    dialog.dispatchEvent(forward);
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('first');

    first.focus();
    const back = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    dialog.dispatchEvent(back);
    expect(back.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('second');
  });
});
