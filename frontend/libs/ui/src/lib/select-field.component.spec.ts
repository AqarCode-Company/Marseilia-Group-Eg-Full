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
}) {
  const fixture = TestBed.createComponent(SelectFieldComponent);
  fixture.componentRef.setInput('options', options);
  if (inputs.label) fixture.componentRef.setInput('label', inputs.label);
  if (inputs.ariaLabel) fixture.componentRef.setInput('ariaLabel', inputs.ariaLabel);
  if (inputs.emptyLabel) fixture.componentRef.setInput('emptyLabel', inputs.emptyLabel);
  if (inputs.value !== undefined) fixture.componentRef.setInput('value', inputs.value);
  if (inputs.disabled !== undefined) fixture.componentRef.setInput('disabled', inputs.disabled);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const trigger = host.querySelector('[role="combobox"]') as HTMLButtonElement;
  return { fixture, host, trigger };
}

function openOptions(fixture: ReturnType<typeof TestBed.createComponent<SelectFieldComponent>>, trigger: HTMLButtonElement) {
  trigger.click();
  fixture.detectChanges();
  return [...(fixture.nativeElement as HTMLElement).querySelectorAll('[role="option"]')] as HTMLButtonElement[];
}

describe('the select', () => {
  it('binds its label to the control, so the label is a name and not decoration', () => {
    const { host, trigger } = render({ label: 'الحالة' });
    const label = host.querySelector('label') as HTMLLabelElement;
    expect(label.textContent?.trim()).toBe('الحالة');
    expect(label.getAttribute('for')).toBe(trigger.id);
    expect(trigger.id).not.toBe('');
  });

  it('falls back to an accessible name when the screen has no room for a visible label', () => {
    const { host, trigger } = render({ ariaLabel: 'حالة التحقق' });
    expect(host.querySelector('label')).toBeNull();
    expect(trigger.getAttribute('aria-label')).toBe('حالة التحقق');
  });

  it('puts the "all" option first and selects it while nothing is filtered', () => {
    const { fixture, trigger } = render({ label: 'الحالة', emptyLabel: 'كل الحالات' });
    expect(trigger.textContent?.trim()).toBe('كل الحالات');
    const items = openOptions(fixture, trigger);
    expect(items[0].textContent?.trim()).toBe('كل الحالات');
    expect(items[0].getAttribute('aria-selected')).toBe('true');
  });

  it('marks the current value, not the first option', () => {
    const { trigger } = render({ label: 'الحالة', value: 'sold' });
    expect(trigger.textContent?.trim()).toBe('مباع');
  });

  it('tells the page which value was picked', () => {
    const { fixture, trigger } = render({ label: 'الحالة' });
    const items = openOptions(fixture, trigger);
    items[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('sold');
  });

  it('takes a value from a form and reports changes back to it', () => {
    const { fixture, trigger } = render({ label: 'الحالة' });
    const seen: (string | number | null)[] = [];

    fixture.componentInstance.writeValue('available');
    fixture.componentInstance.registerOnChange((value) => seen.push(value));
    fixture.detectChanges();
    expect(trigger.textContent?.trim()).toBe('متاح');

    const items = openOptions(fixture, trigger);
    items[1].click();
    expect(seen).toEqual(['sold']);
  });

  it('disables itself when the input says so and when the form does', () => {
    const byInput = render({ label: 'الحالة', disabled: true });
    expect(byInput.trigger.disabled).toBe(true);

    const byForm = render({ label: 'الحالة' });
    byForm.fixture.componentInstance.setDisabledState(true);
    byForm.fixture.detectChanges();
    expect(byForm.trigger.disabled).toBe(true);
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
    const trigger = fixture.nativeElement.querySelector('[role="combobox"]') as HTMLButtonElement;
    expect(trigger.textContent?.trim()).toBe('MLH-000143 · فيلا');

    const items = openOptions(fixture, trigger);
    items[0].click();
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
    const trigger = fixture.nativeElement.querySelector('[role="combobox"]') as HTMLButtonElement;
    expect(trigger.textContent?.trim()).toBe('مشروع حياة');

    const items = openOptions(fixture, trigger);
    items[0].click();
    expect(seen).toEqual([null]);
  });
});
