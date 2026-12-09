import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EmptyStateComponent } from './empty-state.component';

@Component({
  standalone: true,
  imports: [EmptyStateComponent],
  template: `
    <marseilia-empty-state title="مفيش نتايج" message="جرّب فلاتر تانية">
      <a href="/properties">كل العقارات</a>
    </marseilia-empty-state>
  `,
})
class HostComponent {}

describe('EmptyStateComponent', () => {
  it('renders the default copy when nothing is passed', async () => {
    const fixture = TestBed.createComponent(EmptyStateComponent);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('لا توجد نتائج');
    expect(text).toContain('جرّب تغيير الفلاتر');
  });

  it('renders the inputs it is given and projects the caller content', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h2')?.textContent).toContain('مفيش نتايج');
    expect(element.textContent).toContain('جرّب فلاتر تانية');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/properties');
  });
});
