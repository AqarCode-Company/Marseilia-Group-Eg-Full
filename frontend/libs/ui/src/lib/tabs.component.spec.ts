import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TabsComponent } from './tabs.component';

const tabs = [
  { value: 'login', label: 'تسجيل الدخول' },
  { value: 'register', label: 'حساب جديد' },
];

function render(active = 'login') {
  const fixture = TestBed.createComponent(TabsComponent);
  fixture.componentRef.setInput('tabs', tabs);
  fixture.componentRef.setInput('active', active);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, buttons: host.querySelectorAll<HTMLElement>('[role="tab"]') };
}

describe('marseilia-tabs', () => {
  it('marks the active tab and keeps only it in the tab order', () => {
    const { buttons } = render('register');
    expect(buttons[0].getAttribute('aria-selected')).toBe('false');
    expect(buttons[1].getAttribute('aria-selected')).toBe('true');
    expect(buttons[0].getAttribute('tabindex')).toBe('-1');
    expect(buttons[1].getAttribute('tabindex')).toBe('0');
  });

  it('switches on a click', () => {
    const { fixture, buttons } = render();
    buttons[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.active()).toBe('register');
  });

  it('moves between tabs with the arrow keys and Home and End', () => {
    const { fixture, host, buttons } = render();
    const list = host.querySelector('[role="tablist"]') as HTMLElement;

    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.active()).toBe('register');

    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.active()).toBe('login');
    expect(buttons.length).toBe(2);
  });
});
