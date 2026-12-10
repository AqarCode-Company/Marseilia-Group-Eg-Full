import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PageHeaderComponent, PageHeaderNoteDirective } from './page-header.component';

@Component({
  imports: [PageHeaderComponent],
  template: `
    <marseilia-page-header title="المشروعات" description="المشروعات اللي بتظهر في الكتالوج.">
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
    expect(host.querySelector('h1')?.textContent?.trim()).toBe('المشروعات');
    expect(host.querySelector('p')?.textContent?.trim()).toBe('المشروعات اللي بتظهر في الكتالوج.');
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

@Component({
  imports: [PageHeaderComponent, PageHeaderNoteDirective],
  template: `
    <marseilia-page-header title="العقارات">
      <span marseiliaPageHeaderNote>
        <bdi class="numeric" dir="ltr">17</bdi> عقار في القائمة
        <span class="badge bg-ink-100 text-ink-700">مسودة</span>
      </span>
      <button type="button" class="btn-primary">أضف عقار</button>
    </marseilia-page-header>
  `,
})
class NoteHostComponent {}

describe('the page header with markup for its explanation', () => {
  it('renders the projected explanation inside the same paragraph the sentence would use', () => {
    const fixture = TestBed.createComponent(NoteHostComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    const paragraph = host.querySelector('p');
    expect(paragraph?.className).toContain('text-sm');
    expect(paragraph?.querySelector('bdi')?.getAttribute('dir')).toBe('ltr');
    expect(paragraph?.querySelector('.badge')?.textContent?.trim()).toBe('مسودة');
    expect(host.querySelectorAll('h1').length).toBe(1);
  });

  it('keeps the actions out of the explanation', () => {
    const fixture = TestBed.createComponent(NoteHostComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('p button')).toBeNull();
    expect(host.querySelector('header > div:last-child button')?.textContent?.trim()).toBe(
      'أضف عقار',
    );
  });

  it('renders no explanation line when a screen gives neither sentence nor markup', () => {
    const fixture = TestBed.createComponent(BareHostComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('p')).toBeNull();
  });
});
