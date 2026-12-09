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
 *
 * The owner and the amenities are the other half of the same contract. A listing with no owner on
 * record is a unit the office cannot ring, and the amenity set the form sends is the whole set, so a
 * form that loaded none would clear the ones already stored.
 */
function setup(options: { editing?: boolean; overrides?: Record<string, unknown> } = {}) {
  const saved: Record<string, unknown>[] = [];
  const created: Record<string, unknown>[] = [];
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
    amenities: ['parking'],
    ownerContactName: 'أحمد محمود',
    ownerContactPhone: '01000000999',
    rowVersion: 'AAAA',
    ...options.overrides,
  };

  const admin = {
    getProperty: vi.fn(() => of(property)),
    agents: vi.fn(() => of([{ id: 3, displayNameAr: 'منى' }])),
    amenityOptions: vi.fn(() =>
      of([
        { code: 'parking', labelAr: 'جراج' },
        { code: 'pool', labelAr: 'حمام سباحة' },
      ]),
    ),
    updateProperty: vi.fn((_id: number, payload: Record<string, unknown>) => {
      saved.push(payload);
      return of({ ...property, rowVersion: 'BBBB' });
    }),
    createProperty: vi.fn((payload: Record<string, unknown>) => {
      created.push(payload);
      return of(property);
    }),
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
      // The create path navigates to the media screen; the route exists so the test does not leave
      // an unmatched navigation behind.
      provideRouter([{ path: 'properties/:id/media', children: [] }]),
    ],
  });

  const fixture = TestBed.createComponent(PropertyEditorPage);
  fixture.componentRef.setInput('id', options.editing === false ? null : '12');
  fixture.detectChanges();
  return { fixture, admin, saved, created };
}

describe('saving an edit keeps what the listing already had', () => {
  it('sends the delivery status, the project, the agent, the owner and the amenities it loaded', () => {
    const { fixture, saved } = setup();

    fixture.componentInstance.save();
    fixture.detectChanges();

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      deliveryStatus: 'ready',
      projectId: 7,
      assignedAgentId: 3,
      amenities: ['parking'],
      ownerContact: { fullName: 'أحمد محمود', phone: '01000000999' },
    });
  });

  it('sends an unassigned listing as unassigned, not as agent zero', () => {
    const { fixture, saved } = setup({
      overrides: { assignedAgentId: null, projectId: null, deliveryStatus: null },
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

describe('a new listing carries its owner and its amenities', () => {
  it('sends the owner typed into the form and the amenities ticked', () => {
    const { fixture, created } = setup({ editing: false });
    const page = fixture.componentInstance;

    page.form.patchValue({
      titleAr: 'شقة ١٠٠ متر في سيدي سالم',
      locationId: 4,
      ownerName: 'منى عبد الله',
      ownerPhone: '01111112222',
    });
    page.toggleAmenity('pool', true);
    fixture.detectChanges();

    page.save();
    fixture.detectChanges();

    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      amenities: ['pool'],
      ownerContact: { fullName: 'منى عبد الله', phone: '01111112222' },
    });
  });

  it('will not send a phone without a name, because a phone alone cannot become a contact', () => {
    const { fixture, created } = setup({ editing: false });
    const page = fixture.componentInstance;

    page.form.patchValue({
      titleAr: 'شقة ١٠٠ متر في سيدي سالم',
      locationId: 4,
      ownerPhone: '01111112222',
    });
    fixture.detectChanges();

    page.save();
    fixture.detectChanges();

    expect(created).toHaveLength(0);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('اكتب اسم المالك مع الرقم');
  });
});
