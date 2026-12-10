import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { RichTextComponent } from './rich-text.component';

function render(value = '') {
  const fixture = TestBed.createComponent(RichTextComponent);
  const seen: string[] = [];
  fixture.componentInstance.registerOnChange((next) => seen.push(next));
  fixture.componentInstance.writeValue(value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, seen, surface: host.querySelector('[contenteditable]') as HTMLElement };
}

describe('marseilia-rich-text', () => {
  it('shows the formatted body, not the markup', () => {
    const { surface } = render('<h3>عنوان</h3><p>نص <strong>مهم</strong></p>');
    expect(surface.innerHTML).toContain('<h3>عنوان</h3>');
    expect(surface.textContent).toContain('نص مهم');
  });

  it('carries the four toolbar actions and no more', () => {
    const { host } = render();
    const labels = Array.from(host.querySelectorAll('button')).map((button) =>
      button.textContent?.trim(),
    );
    expect(labels).toEqual(['عريض', 'عنوان', 'قائمة', 'فقرة', 'عرض الكود']);
  });

  it('hands the html back to the form when the surface changes', () => {
    const { fixture, surface, seen } = render('<p>قديم</p>');
    surface.innerHTML = '<p>جديد</p>';
    surface.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(seen.at(-1)).toBe('<p>جديد</p>');
  });

  it('opens the source view over the same value and writes back from it', () => {
    const { fixture, host, seen } = render('<p>نص</p>');
    const toggle = Array.from(host.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('عرض الكود'),
    ) as HTMLButtonElement;
    toggle.click();
    fixture.detectChanges();

    const source = host.querySelector('textarea') as HTMLTextAreaElement;
    expect(source.value).toBe('<p>نص</p>');

    source.value = '<p>نص معدل</p>';
    source.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(seen.at(-1)).toBe('<p>نص معدل</p>');
    expect(fixture.componentInstance.value()).toBe('<p>نص معدل</p>');
  });
});
