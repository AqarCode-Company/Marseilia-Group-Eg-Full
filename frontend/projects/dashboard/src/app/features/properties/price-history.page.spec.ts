import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService } from '@marseilia/data-access';
import { PriceHistoryPage } from './price-history.page';

/**
 * The screen says every change is recorded "بتاريخه ومين عمله", so it has to show the name. The row
 * carries an id, the API resolves it, and this pins that the name reaches the table: an id in that
 * column would be a promise the page does not keep.
 */
function setup() {
  const api = {
    priceHistory: vi.fn(() =>
      of([
        {
          changedAt: '2026-12-09T10:00:00Z',
          oldPrice: 1_600_000,
          newPrice: 1_500_000,
          oldStatus: 'published',
          newStatus: 'published',
          note: 'تفاوض على السعر',
          changedByUserId: 7,
          changedByUserName: 'منى عبد الله',
        },
        {
          changedAt: '2026-12-08T10:00:00Z',
          oldPrice: null,
          newPrice: 1_600_000,
          oldStatus: null,
          newStatus: 'published',
          note: null,
          changedByUserId: null,
          changedByUserName: null,
        },
      ]),
    ),
    getProperty: vi.fn(() =>
      of({ id: 12, referenceCode: 'MLH-000142', titleAr: 'شقة ١٢٠ متر في المحلة' }),
    ),
  };

  TestBed.configureTestingModule({
    imports: [PriceHistoryPage],
    providers: [{ provide: AdminApiService, useValue: api }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(PriceHistoryPage);
  fixture.componentRef.setInput('id', '12');
  fixture.detectChanges();
  return { fixture };
}

describe('the price history table', () => {
  it('shows the name of whoever changed the price, not their id', () => {
    const { fixture } = setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('مين عمله');
    expect(text).toContain('منى عبد الله');
    expect(text).not.toContain('7');
  });
});
