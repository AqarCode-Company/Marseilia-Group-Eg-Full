import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The group's mark, in one place.
 *
 * The file is the one marseilia.com serves in its own header, committed unmodified, and this
 * component is the only thing that renders it: the header and the footer used to write the same
 * <img> out twice, which is how two copies of one brand drift apart. Size, loading priority and the
 * dark plate behind the light mark are the only decisions a caller makes; the source, the ratio and
 * the accessible-naming rule stay here.
 *
 * The image is decorative on purpose: the link around it carries the accessible name, and the
 * group's name sits beside it as text, so a screen reader hears "Marseilia, home" once rather than
 * the file name twice.
 */
@Component({
  selector: 'app-brand-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (plate()) {
      <!-- The mark is light grey on transparency, so the header gives it a dark plate. The plate is
           ours; the mark inside it is theirs, untouched. -->
      <span class="grid shrink-0 place-items-center rounded-lg bg-[#1C1B1A] p-1.5 ring-1 ring-white/10">
        <img
          [src]="source"
          [width]="width()"
          [height]="height()"
          alt=""
          [attr.loading]="priority()"
          decoding="async"
          [class]="sizeClass()"
        />
      </span>
    } @else {
      <img
        [src]="source"
        [width]="width()"
        [height]="height()"
        alt=""
        [attr.loading]="priority()"
        decoding="async"
        [class]="sizeClass()"
      />
    }
  `,
})
export class BrandMarkComponent {
  /** The one path the file is served from. Nothing else in the app names it. */
  readonly source = '/img/brand/marseilia-logo.png';

  /**
   * `header` is the responsive pair the header needs: 53x44 on a phone and 67x56 from the small
   * breakpoint up. `footer` stays at 67x56, which is half the 168x140 source, so the file is only
   * ever scaled down.
   */
  readonly size = input<'header' | 'footer'>('footer');

  /** The dark plate the light mark needs on a pale background. */
  readonly plate = input(false);

  /** The header's mark is part of the first paint; the footer's can wait. */
  readonly priority = input<'eager' | 'lazy'>('lazy');

  readonly width = () => 67;

  readonly height = () => 56;

  readonly sizeClass = () =>
    this.size() === 'header'
      ? 'h-[44px] w-[53px] object-contain sm:h-[56px] sm:w-[67px]'
      : 'h-[56px] w-[67px] shrink-0 object-contain';
}
