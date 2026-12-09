import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SiteBootstrapStore } from '@marseilia/content';
import { ServicesPage } from './services.page';

function stubStore(
  options: { linkedProject?: string | null; blocks?: Record<string, string> } = {},
) {
  const blocks = options.blocks ?? {};
  return {
    linkedProject: signal(options.linkedProject ?? null),
    block: (key: string) => blocks[key] ?? null,
  };
}

async function render(options: Parameters<typeof stubStore>[0] = {}) {
  TestBed.configureTestingModule({
    imports: [ServicesPage],
    providers: [provideRouter([]), { provide: SiteBootstrapStore, useValue: stubStore(options) }],
  });
  const fixture = TestBed.createComponent(ServicesPage);
  await fixture.whenStable();
  return fixture;
}

describe('ServicesPage', () => {
  it('renders the linked-project card once', async () => {
    const fixture = await render({ linkedProject: 'مرسيليا جاردن' });
    const element: HTMLElement = fixture.nativeElement;
    const cards = [...element.querySelectorAll('.card')].filter((card) =>
      card.textContent?.includes('المشروع المرتبط'),
    );
    expect(cards).toHaveLength(1);
  });

  it('renders no linked-project card when there is no linked project', async () => {
    const fixture = await render({ linkedProject: null });
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).not.toContain('المشروع المرتبط');
  });

  it('renders the three service cards from the shipped wording when the dashboard has none', async () => {
    const fixture = await render();
    const element: HTMLElement = fixture.nativeElement;
    const headings = [...element.querySelectorAll('article h2')].map((h) => h.textContent?.trim());
    expect(headings).toEqual(['بيع عقار', 'شراء عقار', 'تأجير']);
  });

  it('renders the dashboard block instead of the shipped wording for that service', async () => {
    const fixture = await render({
      blocks: { 'services.sale': '<h2>بيع بسرعة</h2><p>نص من الداشبورد</p>' },
    });
    const element: HTMLElement = fixture.nativeElement;
    const headings = [...element.querySelectorAll('article h2')].map((h) => h.textContent?.trim());
    expect(headings).toEqual(['بيع بسرعة']);
    expect(element.textContent).toContain('نص من الداشبورد');
  });
});
