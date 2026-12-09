import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService } from '@marseilia/data-access';
import { LeadsListPage } from './leads-list.page';

function setup(options: { leads?: unknown[]; rejectWith?: { message: string } } = {}) {
  const created: Record<string, unknown>[] = [];
  const leads = options.leads ?? [];
  const api = {
    listLeads: vi.fn(() =>
      of({ items: leads, page: 1, pageSize: 25, totalCount: leads.length, totalPages: 1 }),
    ),
    agents: vi.fn(() => of([])),
    listProperties: vi.fn(() =>
      of({
        items: [{ id: 12, referenceCode: 'MLH-000142', titleAr: 'شقة ١٢٠ متر' }],
        page: 1,
        pageSize: 100,
        totalCount: 1,
        totalPages: 1,
      }),
    ),
    createLead: vi.fn((payload: Record<string, unknown>) => {
      created.push(payload);
      return options.rejectWith ? throwError(() => options.rejectWith) : of({ id: 42 });
    }),
  };

  TestBed.configureTestingModule({
    imports: [LeadsListPage],
    providers: [
      { provide: AdminApiService, useValue: api }, // The create path navigates to the new lead's screen; the route exists so the test leaves no
      // unmatched navigation behind.
      provideRouter([{ path: 'crm/:id', children: [] }]),
    ],
  });

  const fixture = TestBed.createComponent(LeadsListPage);
  fixture.detectChanges();
  return { fixture, api, created };
}

function buttons(fixture: { nativeElement: HTMLElement }): HTMLButtonElement[] {
  return [...fixture.nativeElement.querySelectorAll('button')];
}

describe('creating a lead', () => {
  it('offers one add action while the form is open, so the second one cannot close it', () => {
    const { fixture } = setup();
    const host = fixture.nativeElement as HTMLElement;

    const add = buttons(fixture).find((button) => button.textContent?.trim() === 'أضف عميل');
    expect(add).toBeDefined();
    add!.click();
    fixture.detectChanges();

    expect(host.querySelector('form')).not.toBeNull();
    // The empty state below the form must not offer a second "أضف عميل" that closes the form the
    // person just filled in.
    const stillThere = buttons(fixture).filter(
      (button) => button.textContent?.trim() === 'أضف عميل',
    );
    expect(stillThere).toHaveLength(0);
  });

  it('sends the typed name and mobile and says why when the API refuses', () => {
    const { fixture, api, created } = setup({
      rejectWith: { message: 'الرقم مسجل عند عميل تاني.' },
    });
    const page = fixture.componentInstance;

    page.toggleNew();
    page.newLead.patchValue({ fullName: 'أحمد محمود', phone: '01000000999' });
    fixture.detectChanges();

    const submit = (fixture.nativeElement as HTMLElement).querySelector(
      'form button[type="submit"]',
    ) as HTMLButtonElement;
    submit.click();
    fixture.detectChanges();

    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ fullName: 'أحمد محمود', phone: '01000000999' });

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('مفيش عميل اتحفظ');
    expect(text).toContain('الرقم مسجل عند عميل تاني.');
    // The form stays open with what was typed, so nothing has to be re-entered.
    expect((fixture.nativeElement as HTMLElement).querySelector('form')).not.toBeNull();
    expect(page.newLead.value.fullName).toBe('أحمد محمود');
  });

  it('sends the email, the source detail and the property the call was about', () => {
    const { fixture, created } = setup();

    const page = fixture.componentInstance;
    page.toggleNew();
    page.newLead.patchValue({
      fullName: 'أحمد محمود',
      phone: '01000000999',
      email: 'ahmed@example.com',
      sourceDetail: 'معرض العقارات',
      propertyId: 12,
    });
    fixture.detectChanges();

    const submit = (fixture.nativeElement as HTMLElement).querySelector(
      'form button[type="submit"]',
    ) as HTMLButtonElement;
    submit.click();
    fixture.detectChanges();

    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      email: 'ahmed@example.com',
      sourceDetail: 'معرض العقارات',
      propertyId: 12,
    });
  });
});
