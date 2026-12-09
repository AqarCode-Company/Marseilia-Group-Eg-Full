import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { SiteBootstrapStore } from '@marseilia/content';
import { PropertiesApiService } from '@marseilia/data-access';
import { PagedResult, PropertySummary } from '@marseilia/models';
import { PropertiesPage } from './properties.page';

const PAGE: PagedResult<PropertySummary> = { items: [], page: 1, pageSize: 12, totalCount: 0, totalPages: 0 };

function setup() {
  const search = vi.fn(() => of(PAGE));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'properties', component: PropertiesPage }]),
      { provide: PropertiesApiService, useValue: { search } },
      {
        provide: SiteBootstrapStore,
        useValue: { titleSuffix: () => '| مرسيليا', block: () => null, linkedProject: signal(null) },
      },
    ],
  });
  return { search };
}

describe('PropertiesPage filters', () => {
  it('reads every filter out of the link and searches with it', async () => {
    const { search } = setup();
    const harness = await RouterTestingHarness.create('/properties?listingType=rent&q=شارع&priceMin=500000&priceMax=900000&bedroomsMin=2&sort=price_asc&page=3');
    const page = harness.routeDebugElement!.componentInstance as PropertiesPage;

    expect(page.filters()).toMatchObject({
      listingType: 'rent',
      q: 'شارع',
      priceMin: 500000,
      priceMax: 900000,
      bedroomsMin: 2,
      sort: 'price_asc',
      page: 3,
    });
    expect(search).toHaveBeenCalledWith(expect.objectContaining({ listingType: 'rent', priceMin: 500000, page: 3 }));
  });

  it('writes a changed filter into the link so it can be shared and reloaded', async () => {
    const { search } = setup();
    const harness = await RouterTestingHarness.create('/properties');
    const page = harness.routeDebugElement!.componentInstance as PropertiesPage;

    page.setListingType('sale');
    await harness.fixture.whenStable();

    const url = TestBed.inject((await import('@angular/router')).Router).url;
    expect(url).toContain('listingType=sale');
    expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ listingType: 'sale' }));
  });

  it('follows the link when the visitor goes back, instead of keeping the old filters', async () => {
    const { search } = setup();
    const harness = await RouterTestingHarness.create('/properties?listingType=sale');
    const page = harness.routeDebugElement!.componentInstance as PropertiesPage;

    const router = TestBed.inject((await import('@angular/router')).Router);
    await router.navigateByUrl('/properties?listingType=rent&bedroomsMin=3');
    await harness.fixture.whenStable();

    expect(page.filters()).toMatchObject({ listingType: 'rent', bedroomsMin: 3, priceMin: null });
    expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ listingType: 'rent', bedroomsMin: 3 }));
  });
});

describe('PropertiesPage filter panel below the desktop breakpoint', () => {
  it('keeps the panel folded until the visitor opens it', async () => {
    setup();
    const harness = await RouterTestingHarness.create('/properties');
    const page = harness.routeDebugElement!.componentInstance as PropertiesPage;
    const panel = harness.routeDebugElement!.nativeElement.querySelector('#filters-panel') as HTMLElement;

    expect(page.filtersOpen()).toBe(false);
    expect(panel.classList.contains('hidden')).toBe(true);
    expect(panel.classList.contains('lg:block')).toBe(true);

    const toggle = harness.routeDebugElement!.nativeElement.querySelector('[aria-controls="filters-panel"]') as HTMLButtonElement;
    toggle.click();
    await harness.fixture.whenStable();

    expect(page.filtersOpen()).toBe(true);
    expect(panel.classList.contains('hidden')).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('counts the filters a visitor would have to clear', async () => {
    setup();
    const harness = await RouterTestingHarness.create('/properties?listingType=rent&priceMin=500000&sort=price_asc');
    const page = harness.routeDebugElement!.componentInstance as PropertiesPage;

    expect(page.activeFilterCount()).toBe(3);
    const badge = harness.routeDebugElement!.nativeElement.querySelector('[aria-controls="filters-panel"] .chip') as HTMLElement;
    expect(badge.textContent?.trim()).toBe('3');
  });
});
