import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PageHeaderComponent } from './page-header.component';

@Component({
  imports: [PageHeaderComponent],
  template: `
    <marseilia-page-header title="المشاريع" description="المشاريع اللي بتظهر في الكتالوج.">
      <button type="button" class="btn-primary">مشروع جديد</button>
    </marseilia-page-header>
  `,
})
class HostComponent {}

@Component({
  imports: [PageHeaderComponent],
  template: `<marseilia-page-header title="التقارير" />`,
})
class BareHostComponent {}

describe('the page header', () => {
  it('gives the screen one h1, its description, and the actions it was given', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelectorAll('h1').length).toBe(1);
    expect(host.querySelector('h1')?.textContent?.trim()).toBe('المشاريع');
    expect(host.querySelector('p')?.textContent?.trim()).toBe('المشاريع اللي بتظهر في الكتالوج.');
    expect(host.querySelector('button')?.textContent?.trim()).toBe('مشروع جديد');
  });

  it('drops the paragraph when there is nothing to explain', () => {
    const fixture = TestBed.createComponent(BareHostComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('h1')?.textContent?.trim()).toBe('التقارير');
    expect(host.querySelector('p')).toBeNull();
  });
});
