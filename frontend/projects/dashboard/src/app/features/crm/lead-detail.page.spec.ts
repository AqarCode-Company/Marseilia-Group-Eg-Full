import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService } from '@marseilia/data-access';
import { LeadDetailPage } from './lead-detail.page';

/**
 * The API sends the lead's email, the agent it is assigned to and its next action, and the screen
 * showed none of the three. An inquiry that arrives with an email address recorded it where nobody
 * could read it, and a lead's owner was invisible on the lead's own page.
 */
function setup(overrides: Record<string, unknown> = {}) {
  const lead = {
    id: 42,
    reference: 'L-000042',
    contactName: 'أحمد محمود',
    phone: '01000000999',
    email: 'ahmed@example.com',
    stage: 'contacted',
    intent: 'buy',
    source: 'website_form',
    sourceDetail: 'معرض العقارات',
    requirements: 'عايز ٣ غرف',
    budgetMin: 1_000_000,
    budgetMax: 2_000_000,
    bedroomsWanted: 3,
    propertyId: null,
    propertyReference: null,
    assignedAgentName: 'منى عبد الله',
    nextActionAtUtc: '2026-12-10T10:00:00Z',
    createdAtUtc: '2026-12-09T00:00:00Z',
    firstResponseAtUtc: null,
    consentRecorded: true,
    rowVersion: 'AAAA',
    activities: [],
    tasks: [],
    ...overrides,
  };

  const api = {
    getLead: vi.fn(() => of(lead)),
    agents: vi.fn(() => of([])),
    listProperties: vi.fn(() =>
      of({ items: [], page: 1, pageSize: 100, totalCount: 0, totalPages: 0 }),
    ),
  };

  TestBed.configureTestingModule({
    imports: [LeadDetailPage],
    providers: [{ provide: AdminApiService, useValue: api }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(LeadDetailPage);
  fixture.componentRef.setInput('id', '42');
  fixture.detectChanges();
  return fixture;
}

describe('the lead screen', () => {
  it('shows the email, the agent it is assigned to and the next action', () => {
    const text = (setup().nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('ahmed@example.com');
    expect(text).toContain('منى عبد الله');
    expect(text).toContain('الإجراء التالي');
  });

  it('says so when a lead is assigned to nobody', () => {
    const text =
      (setup({ assignedAgentName: null }).nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('مش متسند لحد');
  });
});
