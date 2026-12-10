import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { SearchFieldComponent } from './search-field.component';

function render(inputs: { label?: string; placeholder?: string; value?: string }): {
  fixture: ReturnType<typeof TestBed.createComponent<SearchFieldComponent>>;
  host: HTMLElement;
  input: HTMLInputElement;
} {
  const fixture = TestBed.createComponent(SearchFieldComponent);
  fixture.componentRef.setInput('clearLabel', 'مسح البحث');
  if (inputs.label) fixture.componentRef.setInput('label', inputs.label);
  if (inputs.placeholder) fixture.componentRef.setInput('placeholder', inputs.placeholder);
  if (inputs.value !== undefined) fixture.componentRef.setInput('value', inputs.value);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, input: host.querySelector('input') as HTMLInputElement };
}

describe('the search field', () => {
  it('binds its label to the input and passes the placeholder through', () => {
    const { host, input } = render({ label: 'بحث', placeholder: 'كود، عنوان، وصف' });
    const label = host.querySelector('label') as HTMLLabelElement;
    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('placeholder')).toBe('كود، عنوان، وصف');
  });

  it('reports what was typed as it is typed', () => {
    const { fixture, input } = render({ label: 'بحث' });
    input.value = 'شقة';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('شقة');
  });

  it('offers nothing to clear until there is something to clear', () => {
    const empty = render({ label: 'بحث' });
    expect(empty.host.querySelector('button')).toBeNull();

    const typed = render({ label: 'بحث', value: 'شقة' });
    expect(typed.host.querySelector('button')).not.toBeNull();
  });

  it('clears the field and says so in the screen own words', () => {
    const { fixture, host } = render({ label: 'بحث', value: 'شقة' });
    const clear = host.querySelector('button') as HTMLButtonElement;
    expect(clear.getAttribute('aria-label')).toBe('مسح البحث');

    clear.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('');
    expect(host.querySelector('button')).toBeNull();
  });

  it('draws the set search icon, decorative because the label carries the name', () => {
    const { host, input } = render({ label: 'بحث' });
    const icon = host.querySelector('marseilia-icon') as HTMLElement;
    expect(icon).not.toBeNull();
    expect(input.getAttribute('aria-label')).toBeNull();
  });
});
