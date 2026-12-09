import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService, SiteApiService } from '@marseilia/data-access';
import { PropertyEditorPage } from './property-editor.page';

/**
 * The editor writes every column it holds back to the API on save, so a value it never loaded is a
 * value it silently clears. That is what happened to the delivery status, the project and the
 * assigned agent: the form had no control for two of them and the read never carried the third, so
 * opening a listing and pressing save detached it from its project and unassigned it from its agent.
 */
function setup(overrides: Record<string, unknown> = {}) {
  const saved: Record<string, unknown>[] = [];
  const property = {
    id: 12,
    referenceCode: 'MLH-000142',
    titleAr: 'شقة ١٢٠ متر في المحلة',
    propertyTypeCode: 'apartment',
    listingType: 'sale',
    status: 'draft',
    price: 1_500_000,
    priceOnRequest: false,
    locationNameAr: 'المحلة',
    mediaCount: 0,
    primaryImageUrl: null,
    assignedAgentName: 'منى',
    updatedAtUtc: '2026-12-09T00:00:00Z',
    locationId: 4,
    titleEn: null,
    descriptionAr: null,
    addressText: null,
    areaSqm: 120,
    bedrooms: 3,
    bathrooms: 2,
    floor: 2,
    floorsTotal: 5,
    finishing: 'semi',
    deliveryStatus: 'ready',
    rentPeriod: null,
    latitude: null,
    longitude: null,
    projectId: 7,
    assignedAgentId: 3,
    rowVersion: 'AAAA',
    ...overrides,
  };

  const admin = {
    getProperty: vi.fn(() => of(property)),
    agents: vi.fn(() => of([{ id: 3, displayNameAr: 'منى' }])),
    updateProperty: vi.fn((_id: number, payload: Record<string, unknown>) => {
      saved.push(payload);
      return of({ ...property, rowVersion: 'BBBB' });
    }),
    createProperty: vi.fn(),
  };

  const site = {
    referenceData: vi.fn(() =>
      of({
        propertyTypes: [{ id: 1, code: 'apartment', labelAr: 'شقة' }],
        locations: [{ id: 4, parentId: null, kind: 'district', nameAr: 'المحلة', nameEn: null }],
        finishing: [{ code: 'semi', labelAr: 'نصف تشطيب' }],
        amenities: [],
        priceBounds: { min: null, max: null },
      }),
    ),
  };

  TestBed.configureTestingModule({
    imports: [PropertyEditorPage],
    providers: [
      { provide: AdminApiService, useValue: admin },
      { provide: SiteApiService, useValue: site },
      provideRouter([]),
    ],
  });

  const fixture = TestBed.createComponent(PropertyEditorPage);
  fixture.componentRef.setInput('id', '12');
  fixture.detectChanges();
  return { fixture, admin, saved };
}

describe('saving an edit keeps what the listing already had', () => {
  it('sends the delivery status, the project and the assigned agent it loaded', () => {
    const { fixture, saved } = setup();

    fixture.componentInstance.save();
    fixture.detectChanges();

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ deliveryStatus: 'ready', projectId: 7, assignedAgentId: 3 });
  });

  it('sends an unassigned listing as unassigned, not as agent zero', () => {
    const { fixture, saved } = setup({
      assignedAgentId: null,
      projectId: null,
      deliveryStatus: null,
    });

    fixture.componentInstance.save();
    fixture.detectChanges();

    expect(saved[0]).toMatchObject({
      deliveryStatus: null,
      projectId: null,
      assignedAgentId: null,
    });
  });
});
