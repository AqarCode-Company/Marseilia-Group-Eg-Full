import { NewsSummary } from '@marseilia/models';

export interface FeaturedProjectSlide {
  region: string;
  name: string;
  image: string;
  amenities: string[];
  route: string;
}

export interface AchievementCard {
  name: string;
  location: string;
  image: string;
}

export interface GroupStat {
  value: number;
  suffix: string;
  label: string;
}

export const FEATURED_PROJECTS: FeaturedProjectSlide[] = [
  {
    region: 'الساحل الشمالي',
    name: 'مرسيليا بيتش ٥',
    image: '/img/projects/beach5-01-1402.webp',
    amenities: ['حمامات سباحة', 'نهر صناعي', 'شاطئ خاص', 'مسجد', 'سينما'],
    route: '/projects',
  },
  {
    region: 'العاصمة الإدارية الجديدة',
    name: 'جولدن يارد',
    image: '/img/projects/beach5-gusto-1-1402.webp',
    amenities: ['حمامات سباحة', 'منطقة أطفال', 'نادي رياضي', 'مول تجاري'],
    route: '/projects',
  },
  {
    region: 'الإسكندرية',
    name: 'حياة مرسيليا',
    image: '/img/projects/hayat01-1200.webp',
    amenities: ['أمن وحراسة', 'مسجد', 'مول تجاري', 'خدمات صيانة'],
    route: '/projects',
  },
];

export const ACHIEVEMENT_CARDS: AchievementCard[] = [
  { name: 'مرسيليا فلورنس', location: 'الإسكندرية', image: '/img/about-florence.webp' },
  { name: 'بلو باي آسيا', location: 'السخنة', image: '/img/project-bluebay.webp' },
  { name: 'حياة مرسيليا', location: 'الإسكندرية', image: '/img/project-hayat.webp' },
  { name: 'مرسيليا لاند', location: 'العلمين', image: '/img/project-land.webp' },
  { name: 'مرسيليا بيتش ٥', location: 'رأس الحكمة', image: '/img/projects/beach5-vista-1-1402.webp' },
  { name: 'جولدن يارد', location: 'العاصمة الإدارية', image: '/img/projects/hayat02-1200.webp' },
];

export const FALLBACK_NEWS: NewsSummary[] = [
  {
    slug: 'marseilia-beach-5-investment-leap',
    titleAr: 'قفزة استثمارية في مشروع مرسيليا بيتش ٥ برأس الحكمة',
    titleEn: 'Marseilia Beach 5 Investment Leap',
    excerptAr: 'قفزة كبيرة في القيمة الاستثمارية لمشروع مرسيليا بيتش ٥ مع خطط الدولة لتطوير منطقة رأس الحكمة كوجهة استثمارية عالمية.',
    heroImageUrl: '/img/projects/beach5-01-800.webp',
    publishedAtUtc: '2024-11-10T00:00:00Z',
  },
  {
    slug: 'largest-projects-portfolio-north-coast',
    titleAr: 'مرسيليا تمتلك أكبر محفظة مشروعات في الساحل الشمالي',
    titleEn: 'Marseilia Owns The Largest Projects Portfolio',
    excerptAr: 'تجاوزت مبيعات مشروع مرسيليا بيتش ٥ حاجز ٢ مليار جنيه مع استمرار الإقبال على مشروعات المجموعة.',
    heroImageUrl: '/img/projects/beach5-gusto-1-800.webp',
    publishedAtUtc: '2024-12-01T00:00:00Z',
  },
  {
    slug: 'marseilia-group-global-stage',
    titleAr: 'مجموعة مرسيليا تتألق في المعرض العقاري بأبوظبي',
    titleEn: 'Marseilia Group Shines on the Global Stage',
    excerptAr: 'مشاركة فعالة لمجموعة شركات مرسيليا في معرض الأهرام العقاري بأبوظبي لاستعراض أحدث مشروعاتها.',
    heroImageUrl: '/img/projects/hayat01-800.webp',
    publishedAtUtc: '2024-11-10T00:00:00Z',
  },
  {
    slug: 'najm-marseilia-event-2024',
    titleAr: 'احتفالية نجم مرسيليا السنوية لتكريم الكوادر المتميزة',
    titleEn: 'Najm Marseilia Event 2024',
    excerptAr: 'في احتفالية سنوية متميزة، كرمت مجموعة مرسيليا موظفيها المتميزين تقديراً لالتزامهم وإنجازاتهم.',
    heroImageUrl: '/img/projects/hayat03-800.webp',
    publishedAtUtc: '2024-11-10T00:00:00Z',
  },
];

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function figureInPhrase(phrase: string | null): number {
  if (!phrase) return 0;
  const latin = phrase.replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));
  const numbers = latin.match(/[0-9]+/g) ?? [];
  if (numbers.length !== 1) return 0;
  return Number(numbers[0]);
}

export function scrollCarouselTrack(track: HTMLElement, direction: 1 | -1): void {
  const card = track.querySelector('li') as HTMLElement | null;
  const step = card ? card.offsetWidth + 24 : Math.round(track.clientWidth * 0.8);
  const rtl = getComputedStyle(track).direction === 'rtl';
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  track.scrollBy({ left: direction * step * (rtl ? -1 : 1), behavior: reduced ? 'auto' : 'smooth' });
}
