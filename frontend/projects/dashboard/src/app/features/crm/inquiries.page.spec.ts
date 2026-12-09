import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService } from '@marseilia/data-access';
import { InquiriesPage } from './inquiries.page';

/**
 * The incoming inquiries are the office's raw material, and the table used to print the API's kind
 * code in English inside an Arabic screen, never show what the visitor actually wrote, and stop at
 * the first twenty-five rows without saying so.
 */
function inquiry(id: number) {
  return {
    id,
    publicReference: `INQ-${id}`,
    kind: 'contact_message',
    fullName: 'أحمد محمود',
    phone: '01000000999',
    message: 'بسأل على شقة ٣ غرف في المحلة',
    propertyReference: null,
    status: 'new',
    leadId: null,
    consentRecorded: true,
    createdAtUtc: '2026-12-09T00:00:00Z',
  };
}

function setup(totalCount = 60) {
  const api = {
    inquiries: vi.fn((query: { page: number; pageSize: number }) =>
      of({
        items: [inquiry(query.page)],
        page: query.page,
        pageSize: query.pageSize,
        totalCount,
        totalPages: Math.ceil(totalCount / query.pageSize),
      }),
    ),
  };

  TestBed.configureTestingModule({
    imports: [InquiriesPage],
    providers: [{ provide: AdminApiService, useValue: api }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(InquiriesPage);
  fixture.detectChanges();
  return { fixture, api };
}

describe('the inquiries table', () => {
  it('names the kind in Arabic and shows what the visitor wrote', () => {
    const { fixture } = setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('رسالة');
    expect(text).not.toContain('contact_message');
    expect(text).toContain('بسأل على شقة ٣ غرف في المحلة');
  });

  it('says how many inquiries there are and can reach the next page', () => {
    const { fixture, api } = setup(60);
    const host = fixture.nativeElement as HTMLElement;

    expect(host.textContent ?? '').toContain('٦٠');

    const next = [...host.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'التالي',
    ) as HTMLButtonElement;
    expect(next).toBeDefined();
    next.click();
    fixture.detectChanges();

    expect(api.inquiries).toHaveBeenLastCalledWith({ page: 2, pageSize: 25 });
  });
});
