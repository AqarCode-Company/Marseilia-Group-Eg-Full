import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { SelectFieldComponent, SelectOption } from './select-field.component';

const options: SelectOption[] = [
  { value: 'available', label: 'متاح' },
  { value: 'sold', label: 'مباع' },
];

function render(inputs: {
  label?: string;
  ariaLabel?: string;
  emptyLabel?: string;
  value?: string;
  disabled?: boolean;
}): {
  fixture: ReturnType<typeof TestBed.createComponent<SelectFieldComponent>>;
  host: HTMLElement;
  select: HTMLSelectElement;
} {
  const fixture = TestBed.createComponent(SelectFieldComponent);
  fixture.componentRef.setInput('options', options);
  if (inputs.label) fixture.componentRef.setInput('label', inputs.label);
  if (inputs.ariaLabel) fixture.componentRef.setInput('ariaLabel', inputs.ariaLabel);
  if (inputs.emptyLabel) fixture.componentRef.setInput('emptyLabel', inputs.emptyLabel);
  if (inputs.value !== undefined) fixture.componentRef.setInput('value', inputs.value);
  if (inputs.disabled !== undefined) fixture.componentRef.setInput('disabled', inputs.disabled);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, select: host.querySelector('select') as HTMLSelectElement };
}

describe('the select', () => {
  it('binds its label to the control, so the label is a name and not decoration', () => {
    const { host, select } = render({ label: 'الحالة' });
    const label = host.querySelector('label') as HTMLLabelElement;
    expect(label.textContent?.trim()).toBe('الحالة');
    expect(label.getAttribute('for')).toBe(select.id);
    expect(select.id).not.toBe('');
  });

  it('falls back to an accessible name when the screen has no room for a visible label', () => {
    const { host, select } = render({ ariaLabel: 'حالة التحقق' });
    expect(host.querySelector('label')).toBeNull();
    expect(select.getAttribute('aria-label')).toBe('حالة التحقق');
  });

  it('puts the "all" option first and selects it while nothing is filtered', () => {
    const { select } = render({ label: 'الحالة', emptyLabel: 'كل الحالات' });
    expect(select.options[0].textContent?.trim()).toBe('كل الحالات');
    expect(select.value).toBe('');
  });

  it('marks the current value, not the first option', () => {
    const { select } = render({ label: 'الحالة', value: 'sold' });
    expect(select.value).toBe('sold');
  });

  it('tells the page which value was picked', () => {
    const { fixture, select } = render({ label: 'الحالة' });
    select.value = 'sold';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('sold');
  });

  it('takes a value from a form and reports changes back to it', () => {
    const { fixture, select } = render({ label: 'الحالة' });
    const seen: (string | number | null)[] = [];

    fixture.componentInstance.writeValue('available');
    fixture.componentInstance.registerOnChange((value) => seen.push(value));
    fixture.detectChanges();
    expect(select.value).toBe('available');

    select.value = 'sold';
    select.dispatchEvent(new Event('change'));
    expect(seen).toEqual(['sold']);
  });

  it('disables itself when the input says so and when the form does', () => {
    const byInput = render({ label: 'الحالة', disabled: true });
    expect(byInput.select.disabled).toBe(true);

    const byForm = render({ label: 'الحالة' });
    byForm.fixture.componentInstance.setDisabledState(true);
    byForm.fixture.detectChanges();
    expect(byForm.select.disabled).toBe(true);
  });

  it('draws the set own chevron and keeps it out of the click path', () => {
    const { host } = render({ label: 'الحالة' });
    const icon = host.querySelector('marseilia-icon') as HTMLElement;
    expect(icon).not.toBeNull();
    expect(icon.className).toContain('pointer-events-none');
  });
  it('points at a row id: the element shows it as text and the form gets the number back', () => {
    const fixture = TestBed.createComponent(SelectFieldComponent);
    fixture.componentRef.setInput('options', [
      { value: 12, label: 'MLH-000142 · شقة' },
      { value: 13, label: 'MLH-000143 · فيلا' },
    ] satisfies SelectOption[]);
    fixture.componentRef.setInput('label', 'العقار');
    const seen: (string | number | null)[] = [];
    fixture.componentInstance.registerOnChange((value) => seen.push(value));
    fixture.componentInstance.writeValue(13);
    fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    expect(select.value).toBe('13');

    select.value = '12';
    select.dispatchEvent(new Event('change'));
    expect(seen).toEqual([12]);
  });

  it('hands the empty option whatever value the form holds for no choice', () => {
    const fixture = TestBed.createComponent(SelectFieldComponent);
    fixture.componentRef.setInput('options', [{ value: 7, label: 'مشروع حياة' }] satisfies SelectOption[]);
    fixture.componentRef.setInput('emptyLabel', 'بدون مشروع');
    fixture.componentRef.setInput('emptyValue', null);
    const seen: (string | number | null)[] = [];
    fixture.componentInstance.registerOnChange((value) => seen.push(value));
    fixture.componentInstance.writeValue(7);
    fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    expect(select.value).toBe('7');

    select.value = '';
    select.dispatchEvent(new Event('change'));
    expect(seen).toEqual([null]);
  });
});
