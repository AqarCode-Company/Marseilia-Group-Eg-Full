import { Directive, input } from '@angular/core';

/**
 * A short explanation on hover and keyboard focus for an icon or a terse label. The bubble is drawn
 * by the `.has-tip` rules in tokens.css so it inherits the palette and respects reduced motion; the
 * host still needs its own `aria-label`, since the bubble is decoration for sighted users.
 */
@Directive({
  selector: '[appTooltip]',
  host: {
    class: 'has-tip',
    '[attr.data-tip]': 'appTooltip()',
  },
})
export class TooltipDirective {
  readonly appTooltip = input.required<string>();
}
