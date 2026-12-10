import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import {
  StatusBadgeComponent,
  StatusTone,
  projectStatusLabel,
  projectStatusTone,
  verificationLabel,
  verificationTone,
} from './status-badge.component';

function render(label: string, tone?: StatusTone, title?: string): HTMLElement {
  const fixture = TestBed.createComponent(StatusBadgeComponent);
  fixture.componentRef.setInput('label', label);
  if (tone) fixture.componentRef.setInput('tone', tone);
  if (title) fixture.componentRef.setInput('title', title);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('the status badge', () => {
  it("writes the label the page gives it, in the page's own language", () => {
    const badge = render('مؤكد', 'success');
    expect(badge.textContent?.trim()).toBe('مؤكد');
  });

  it('carries the tone as the palette class, not as a colour literal', () => {
    expect(render('مؤكد', 'success').querySelector('span')?.className).toContain(
      'text-success-600',
    );
    expect(render('مسودة', 'neutral').querySelector('span')?.className).toContain('text-ink-600');
    expect(render('متأخر', 'danger').querySelector('span')?.className).toContain('text-danger-700');
  });

  it('is neutral when no tone is asked for', () => {
    expect(render('حاجة').querySelector('span')?.className).toContain('text-ink-600');
  });

  it('shows what the short label leaves out on hover', () => {
    expect(
      render('مرجح', 'warning', 'البيانات مرجحة').querySelector('span')?.getAttribute('title'),
    ).toBe('البيانات مرجحة');
  });
});

describe('the status vocabularies', () => {
  it('names every verification status the dashboard can hold', () => {
    expect(verificationLabel('Confirmed')).toBe('مؤكد');
    expect(verificationLabel('Probable')).toBe('مرجح');
    expect(verificationLabel('Possible')).toBe('محتمل');
    expect(verificationLabel('Observed')).toBe('مرصود');
    expect(verificationLabel('Unverified')).toBe('غير مؤكد');
    expect(verificationLabel('NotPublished')).toBe('غير منشور');
  });

  it('tones a confirmation apart from a guess', () => {
    expect(verificationTone('Confirmed')).toBe('success');
    expect(verificationTone('Probable')).toBe('warning');
    expect(verificationTone('Unverified')).toBe('neutral');
  });

  it('names the project statuses the catalogue stores', () => {
    expect(projectStatusLabel('planned')).toBe('مخطط');
    expect(projectStatusLabel('under_construction')).toBe('تحت الإنشاء');
    expect(projectStatusLabel('ready')).toBe('جاهز');
    expect(projectStatusTone('ready')).toBe('success');
  });

  // A code the table does not know is named in Arabic, never printed: an English token in an
  // Arabic screen is the defect this vocabulary exists to close. The word is still visibly not a
  // real state, so a missing label shows up as missing rather than as a plausible one.
  it('names an unknown code in Arabic rather than printing the stored code', () => {
    expect(verificationLabel('Sold')).toBe('غير معروف');
    expect(verificationTone('Sold')).toBe('neutral');
    expect(projectStatusLabel('something_new')).toBe('غير معروف');
    expect(verificationLabel(null)).toBe('—');
  });
});
