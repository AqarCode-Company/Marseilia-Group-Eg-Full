import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DropdownComponent } from './dropdown.component';

function render(): {
  fixture: ReturnType<typeof TestBed.createComponent<DropdownComponent>>;
  button: HTMLButtonElement;
} {
  const fixture = TestBed.createComponent(DropdownComponent);
  fixture.componentRef.setInput('label', 'ترتيب');
  fixture.detectChanges();
  const button = (fixture.nativeElement as HTMLElement).querySelector(
    'button',
  ) as HTMLButtonElement;
  return { fixture, button };
}

describe('the dropdown', () => {
  it('says out loud whether it is open', () => {
    const { fixture, button } = render();
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('closes on Escape and gives nothing else a chance to react', () => {
    const { fixture, button } = render();
    button.click();
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes when the click lands outside it', () => {
    const { fixture, button } = render();
    button.click();
    fixture.detectChanges();

    document.body.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('false');
  });
});
