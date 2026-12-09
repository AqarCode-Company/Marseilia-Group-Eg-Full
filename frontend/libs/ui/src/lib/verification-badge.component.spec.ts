import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { VerificationBadgeComponent } from './verification-badge.component';

describe('VerificationBadgeComponent', () => {
  it('says nothing when no status is given', async () => {
    const fixture = TestBed.createComponent(VerificationBadgeComponent);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');
  });

  it('labels a probable value and explains it in the title', async () => {
    const fixture = TestBed.createComponent(VerificationBadgeComponent);
    fixture.componentRef.setInput('status', 'Probable');
    await fixture.whenStable();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('span');
    expect(badge?.textContent).toContain('مرجح');
    expect(badge?.getAttribute('title')).toContain('في انتظار تأكيد المالك');
  });

  it('hides a confirmed value, which needs no disclaimer', async () => {
    const fixture = TestBed.createComponent(VerificationBadgeComponent);
    fixture.componentRef.setInput('status', 'Confirmed');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('span')).toBeNull();
  });
});
