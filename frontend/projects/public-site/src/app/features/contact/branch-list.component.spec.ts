import { TestBed } from '@angular/core/testing';
import { I18nService } from '@marseilia/content';
import { BranchRow } from '@marseilia/data-access';
import { BranchListComponent } from './branch-list.component';

function branch(overrides: Partial<BranchRow>): BranchRow {
  return {
    id: 1,
    slug: 'alexandria',
    kind: 'corporate',
    nameAr: 'الإسكندرية (الفرع الرئيسي)',
    nameEn: 'Alexandria (head office)',
    addressAr: '17 شارع سوريا، رشدي، الإسكندرية',
    addressEn: '17 Syria St, Rushdy, Alexandria',
    phone: '03 5414202',
    phoneAlt: '03 5414203',
    phoneAlt2: '03 5414204',
    fax: '03 5414205',
    mobile: '01001772467',
    latitude: null,
    longitude: null,
    verificationStatus: 'Confirmed',
    sortOrder: 10,
    ...overrides,
  };
}

const JEDDAH = branch({
  id: 5,
  slug: 'jeddah',
  nameAr: 'المملكة العربية السعودية - جدة',
  nameEn: 'Saudi Arabia - Jeddah',
  addressAr: null,
  addressEn: null,
  phone: null,
  phoneAlt: null,
  phoneAlt2: null,
  fax: null,
  mobile: null,
  latitude: 21.521561,
  longitude: 39.156177,
  sortOrder: 50,
});

function render(branches: BranchRow[], arabic = true) {
  TestBed.configureTestingModule({
    imports: [BranchListComponent],
    providers: [
      {
        provide: I18nService,
        useValue: {
          isArabic: () => arabic,
          t: (value: string) => value,
          pick: (ar: string | null | undefined, en?: string | null) => (arabic ? ar : (en ?? ar)) ?? '',
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(BranchListComponent);
  fixture.componentRef.setInput('branches', branches);
  fixture.detectChanges();
  return fixture;
}

describe('BranchListComponent', () => {
  it('renders one card per published office', () => {
    const fixture = render([branch({}), JEDDAH]);
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelectorAll('article')).toHaveLength(2);
  });

  it('turns every published number into a click-to-call link', () => {
    const fixture = render([branch({})]);
    const element: HTMLElement = fixture.nativeElement;
    const links = [...element.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['tel:035414202', 'tel:035414203', 'tel:035414204', 'tel:01001772467']);
  });

  it('shows the fax as text, not as a number to call', () => {
    const fixture = render([branch({})]);
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('03 5414205');
    expect([...element.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href'))).not.toContain(
      'tel:035414205',
    );
  });

  it('never invents a phone for an office that publishes none, and links the map instead', () => {
    const fixture = render([JEDDAH]);
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelectorAll('a[href^="tel:"]')).toHaveLength(0);
    expect(element.querySelector('a[href*="openstreetmap.org"]')).not.toBeNull();
    expect(element.textContent).toContain('جدة');
  });

  it('shows the English name and address when the page is English', () => {
    const fixture = render([branch({})], false);
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Alexandria (head office)');
    expect(element.textContent).toContain('17 Syria St, Rushdy, Alexandria');
  });

  it('keeps a leading zero when it builds the dial link', () => {
    const fixture = render([branch({})]);
    expect(fixture.componentInstance.dial('02 24199213')).toBe('0224199213');
  });
});
