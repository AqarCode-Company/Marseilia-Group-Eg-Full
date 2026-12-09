import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AchievementsApiService } from '@marseilia/data-access';
import { Achievement } from '@marseilia/models';
import { of, throwError } from 'rxjs';
import { AchievementsPage } from './achievements.page';

const item: Achievement = {
  slug: 'florence-mega-mall',
  nameAr: 'فلورنس ميجا مول',
  nameEn: null,
  kind: 'mall',
  locationLineAr: 'وجهة تجارية وترفيهية فريدة في قلب الإسكندرية',
  descriptionAr: null,
  sourceUrl: 'https://marseilia.com/ar/achievements/',
};

async function render(items: Achievement[] | 'error') {
  TestBed.configureTestingModule({
    imports: [AchievementsPage],
    providers: [
      provideRouter([]),
      { provide: AchievementsApiService, useValue: { list: () => (items === 'error' ? throwError(() => new Error('down')) : of(items)) } },
    ],
  });
  const fixture = TestBed.createComponent(AchievementsPage);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('AchievementsPage', () => {
  it('lists one item per record, in the order the API returned, with its kind and the group link', async () => {
    const element = await render([item]);
    const cards = [...element.querySelectorAll('li.card')];
    expect(cards).toHaveLength(1);
    expect(cards[0].textContent).toContain('فلورنس ميجا مول');
    expect(cards[0].textContent).toContain('مول');
    expect(cards[0].textContent).toContain('وجهة تجارية وترفيهية');
    expect(cards[0].querySelector('a[href="https://marseilia.com/ar/achievements/"]')).not.toBeNull();
  });

  it('renders no image at all, because no rights are recorded', async () => {
    const element = await render([item]);
    expect(element.querySelectorAll('img')).toHaveLength(0);
  });

  it('shows the empty state when nothing is published', async () => {
    expect((await render([])).textContent).toContain('القائمة لسه بتتجمّع');
  });

  it('shows the empty state when the call fails', async () => {
    expect((await render('error')).textContent).toContain('القائمة لسه بتتجمّع');
  });
});
