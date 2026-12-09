import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService } from '@marseilia/data-access';
import { formatNumber } from '@marseilia/util';
import { PipelinePage } from './pipeline.page';

/**
 * The board asks the list endpoint for one page of a hundred open leads. Before this, it drew the
 * columns from those hundred and never looked at the total in the response, so an office with three
 * hundred open leads saw a board that said nothing about the other two hundred and acted on it.
 */
function lead(id: number) {
  return {
    id,
    reference: `LD-${id}`,
    contactName: `عميل ${id}`,
    phone: '01000000999',
    stage: 'new',
    intent: 'buy',
    source: 'website_form',
    propertyReference: null,
    nextActionAtUtc: null,
    nextActionType: null,
    assignedAgentName: null,
    createdAtUtc: '2026-12-09T00:00:00Z',
  };
}

function setup(totalCount: number, items: unknown[]) {
  const api = {
    listLeads: vi.fn(() =>
      of({ items, page: 1, pageSize: 100, totalCount, totalPages: Math.ceil(totalCount / 100) }),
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

describe('the pipeline board and the leads it cannot fit', () => {
  it('says how many open leads are missing from the columns', () => {
    const fixture = setup(300, [lead(1), lead(2)]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain(formatNumber(300));
    expect(text).toContain(formatNumber(298));
    expect(text).toContain('قائمة العملاء');
  });

  it('says nothing when the board holds every open lead', () => {
    const fixture = setup(2, [lead(1), lead(2)]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).not.toContain('ناقصها');
  });
});
