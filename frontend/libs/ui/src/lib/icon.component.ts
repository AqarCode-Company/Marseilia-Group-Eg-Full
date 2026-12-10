import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideArrowRight,
  lucideArrowUpRight,
  lucideBuilding2,
  lucideCalendarDays,
  lucideChartColumn,
  lucideChevronDown,
  lucideChevronLeft,
  lucideChevronUp,
  lucideFileText,
  lucideLayers,
  lucideMapPin,
  lucideMoon,
  lucideNewspaper,
  lucideSearch,
  lucideSettings,
  lucideSun,
  lucideTrophy,
  lucideUsers,
  lucideX,
} from '@ng-icons/lucide';

/**
 * The icons the product uses, and the only place a new one is added.
 *
 * The set is Lucide, drawn on its 24px grid with its own 2px stroke and round joins. A screen
 * asks for a name from this map; it cannot pass an SVG, a stroke width or a colour of its own, so
 * the product cannot drift into two icon languages or three stroke weights. Icons are compiled
 * into the bundle from `@ng-icons/lucide`, so nothing is fetched at runtime and no CDN is involved.
 *
 * The names are the map's keys, not the package's export names: `building-2` reads the same in a
 * template as the screen's own vocabulary.
 */
const ICONS = {
  'arrow-left': lucideArrowLeft,
  'arrow-right': lucideArrowRight,
  'arrow-up-right': lucideArrowUpRight,
  'building-2': lucideBuilding2,
  'calendar-days': lucideCalendarDays,
  'chart-column': lucideChartColumn,
  'chevron-down': lucideChevronDown,
  'chevron-left': lucideChevronLeft,
  'chevron-up': lucideChevronUp,
  'file-text': lucideFileText,
  layers: lucideLayers,
  'map-pin': lucideMapPin,
  moon: lucideMoon,
  newspaper: lucideNewspaper,
  search: lucideSearch,
  settings: lucideSettings,
  sun: lucideSun,
  trophy: lucideTrophy,
  users: lucideUsers,
  x: lucideX,
} as const;

export type IconName = keyof typeof ICONS;

/**
 * ng-icons looks an icon up by the camel-cased form of the name a template passes
 * (`chevron-down` becomes `chevronDown`), so the map it is given is keyed that way. The names a
 * screen uses stay kebab-case, which is how the set's own documentation writes them.
 */
const PROVIDED = Object.fromEntries(
  Object.entries(ICONS).map(([key, svg]) => [
    key.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()),
    svg,
  ]),
);

/**
 * The three sizes the set is designed for. Lucide draws on a 24px grid; 24, 20 and 16 are the
 * steps it stays legible at, and every icon in the product comes from one of them.
 */
const SIZES = { sm: '1rem', md: '1.25rem', lg: '1.5rem' } as const;

export type IconSize = keyof typeof SIZES;

/**
 * One icon, at one of the set's sizes.
 *
 * Decorative by default: an icon beside a word is hidden from assistive technology, because the
 * word is the meaning. Pass `label` only when the icon stands alone and is the whole meaning.
 */
@Component({
  selector: 'marseilia-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon],
  providers: [...provideIcons(PROVIDED)],
  host: { class: 'inline-flex shrink-0 align-middle' },
  template: `
    <ng-icon
      [name]="name()"
      [size]="pixels()"
      [attr.role]="label() ? 'img' : null"
      [attr.aria-label]="label()"
      [attr.aria-hidden]="label() ? null : 'true'"
    />
  `,
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly size = input<IconSize>('md');
  readonly label = input<string | null>(null);

  readonly pixels = computed(() => SIZES[this.size()]);
}
