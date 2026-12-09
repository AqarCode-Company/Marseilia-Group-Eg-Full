import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService } from '@marseilia/data-access';
import { STAGE_LABELS } from '@marseilia/models';
import { PipelinePage } from './pipeline.page';

/**
 * The stage codes the API accepts, copied from CrmEnums.cs: new, contacted, qualified, viewing,
 * offer, won, lost. The screens used to spell the fifth one 'negotiating', which the API has never
 * known, so an offer-stage lead was missing from the pipeline board and choosing that stage on the
 * lead screen sent a code the API refused. This file is the place that drift shows up as red.
 */
const API_STAGES = ['new', 'contacted', 'qualified', 'viewing', 'offer', 'won', 'lost'] as const;

function pipeline(leads: unknown[]) {
  const api = {
    listLeads: vi.fn(() =>
      of({ items: leads, page: 1, pageSize: 100, totalCount: leads.length, totalPages: 1 }),
    ),
  };

  TestBed.configureTestingModule({
    imports: [PipelinePage],
    providers: [{ provide: AdminApiService, useValue: api }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(PipelinePage);
  fixture.detectChanges();
  return fixture;
}

describe('lead stages match the API', () => {
  it('names every stage the API accepts, and nothing it does not', () => {
    expect(Object.keys(STAGE_LABELS).sort()).toEqual([...API_STAGES].sort());
  });

  it('shows a lead in the offer stage instead of dropping it off the board', () => {
    const fixture = pipeline([
      {
        id: 1,
        reference: 'LD-1',
        contactName: 'أحمد محمود',
        phone: '01000000999',
        stage: 'offer',
        intent: 'buy',
        source: 'website_form',
        propertyReference: 'MLH-000142',
        nextActionAtUtc: null,
        nextActionType: null,
        assignedAgentName: null,
        createdAtUtc: '2026-12-09T00:00:00Z',
      },
    ]);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('أحمد محمود');
    expect(text).toContain('تفاوض');
  });
});
