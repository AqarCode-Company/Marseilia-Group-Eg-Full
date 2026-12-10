/**
 * The dashboard matrix fixtures.
 *
 * These payloads are hand-written, not captured from the API. The dashboard endpoints are
 * behind auth and there is no test login, so the shapes were read off the data-access
 * services and typed by hand. They match the API today; the known cost is that they drift
 * when a field is renamed, and nothing here will tell you when that happens. The matrix
 * therefore proves layout, RTL and contrast, not API compatibility.
 */
import type { DashboardState } from '../../dashboard-matrix';

export const authRefresh = { accessToken: 'matrix-token', expiresIn: 3600 };

export const authMe = {
  id: 1,
  fullName: 'مالك العقارات',
  email: 'owner@marseilia.com',
  roles: ['Owner'],
  permissions: ['settings.manage', 'properties.read', 'properties.write', 'leads.read', 'reports.read'],
  mustChangePassword: false,
  agentId: null,
};

const property = (id: number, code: string, title: string, status: string, media: number) => ({
  id,
  referenceCode: code,
  titleAr: title,
  propertyTypeCode: 'apartment',
  listingType: 'sale',
  status,
  price: 2500000,
  priceOnRequest: false,
  locationNameAr: 'المحلة الكبرى',
  mediaCount: media,
  primaryImageUrl: '/api-fixtures/dashboard/media/placeholder-1.svg',
  assignedAgentName: 'أحمد',
  updatedAtUtc: '2026-12-09T10:00:00Z',
});

export const propertiesPage = {
  items: [
    property(12, 'MLH-000142', 'شقة ١٢٠ متر - المحلة', 'available', 3),
    property(13, 'MLH-000143', 'فيلا ٣٠٠ متر - سيدي سالم', 'reserved', 1),
  ],
  page: 2,
  pageSize: 25,
  totalCount: 60,
  totalPages: 3,
};

export const propertiesEmpty = { items: [], page: 1, pageSize: 25, totalCount: 0, totalPages: 0 };

export const property12 = {
  id: 12,
  referenceCode: 'MLH-000142',
  titleAr: 'شقة ١٢٠ متر - المحلة',
  titleEn: null,
  descriptionAr: 'شقة في وسط المدينة.',
  propertyType: 'apartment',
  listingType: 'rent',
  rentPeriod: 'month',
  locationId: 1,
  addressLineAr: 'شارع البحر',
  price: 12000,
  priceOnRequest: false,
  areaSqm: 120,
  bedrooms: 3,
  bathrooms: 2,
  floorsTotal: 5,
  floorNumber: 2,
  finishing: 'finished',
  deliveryStatus: 'ready',
  status: 'available',
  isPublished: true,
  rowVersion: 'AAAA',
  assignedAgentId: null,
  projectId: null,
  amenities: ['مصعد'],
  media: [
    { id: 1, url: '/api-fixtures/dashboard/media/placeholder-1.svg', sortOrder: 1, isPrimary: true },
    { id: 2, url: '/api-fixtures/dashboard/media/placeholder-2.svg', sortOrder: 2, isPrimary: false },
  ],
  updatedAtUtc: '2026-12-09T10:00:00Z',
};

const lead = (id: number, name: string, stage: string, source: string) => ({
  id,
  // The list binds contactName and the detail screen binds fullName, so both are supplied.
  contactName: name,
  fullName: name,
  phone: '01000000999',
  stage,
  source,
  intent: 'buy',
  nextActionAtUtc: '2026-12-11T10:00:00Z',
  assignedAgentName: null,
  createdAtUtc: '2026-12-09T10:00:00Z',
  updatedAtUtc: '2026-12-09T10:00:00Z',
});

export const leadsPage = {
  items: [lead(7, 'أحمد محمود', 'new', 'website_form'), lead(8, 'منى عبد الله', 'viewing', 'whatsapp_click')],
  page: 2,
  pageSize: 25,
  totalCount: 60,
  totalPages: 3,
};

export const leadsEmpty = { items: [], page: 1, pageSize: 25, totalCount: 0, totalPages: 0 };

export const contentBlocks = [
  {
    id: 1,
    key: 'services.sale',
    locale: 'ar',
    title: null,
    bodyHtml: '<h2>بيع عقار</h2><p>تسعير مبني على صفقات فعلية في نفس الشارع.</p>',
    isPublished: true,
    verificationStatus: 'Confirmed',
    updatedAtUtc: '2026-12-09T10:00:00Z',
  },
  {
    id: 2,
    key: 'about.intro',
    locale: 'ar',
    title: 'من نحن',
    bodyHtml: '<p>مرسيليا جروب، فرع من مجموعة عاملة في العقارات.</p>',
    isPublished: true,
    verificationStatus: 'Observed',
    updatedAtUtc: '2026-12-09T10:00:00Z',
  },
];

export const contentBlocksEmpty: typeof contentBlocks = [];

export const settings = [
  { key: 'site.phone', groupName: 'contact', value: '0402222222', valueType: 'string', isPublic: true, verificationStatus: 'Confirmed', descriptionAr: 'رقم تليفون المكتب' },
  { key: 'site.whatsapp', groupName: 'contact', value: '201000000000', valueType: 'string', isPublic: true, verificationStatus: 'Observed', descriptionAr: null },
  { key: 'site.tagline', groupName: 'content', value: 'مرسيليا جروب', valueType: 'string', isPublic: true, verificationStatus: 'Unverified', descriptionAr: null },
];

export const referenceData = {
  propertyTypes: [
    { id: 1, code: 'apartment', labelAr: 'شقة' },
    { id: 2, code: 'villa', labelAr: 'فيلا' },
  ],
  locations: [{ id: 1, parentId: null, kind: 'city', nameAr: 'المحلة الكبرى', nameEn: null }],
  finishing: [
    { code: 'finished', labelAr: 'متشطب' },
    { code: 'semi_finished', labelAr: 'نصف تشطيب' },
  ],
  amenities: ['مصعد', 'جراج'],
  priceBounds: { min: 100000, max: 9000000 },
};

export const agents = [{ id: 1, displayNameAr: 'أحمد محمود' }];

/** Which payload a route gets, by state. */
export const byState = {
  properties: { happy: propertiesPage, empty: propertiesEmpty },
  crm: { happy: leadsPage, empty: leadsEmpty },
  content: { happy: contentBlocks, empty: contentBlocksEmpty },
} as const satisfies Record<string, Record<DashboardState, unknown>>;
