import { Directive, ElementRef, OnDestroy, afterNextRender, inject, input } from '@angular/core';

/**
 * Reveals an element once, the first time it comes into view.
 *
 * The class does the work (see tokens.css): the element starts slightly low and transparent and
 * settles into place. `appReveal` takes an index so a row of cards arrives in a short stagger
 * instead of all at once. A visitor who asked for reduced motion gets the element immediately and
 * no transition, and a browser without IntersectionObserver simply shows it.
 */
@Directive({ selector: '[appReveal]' })
export class RevealDirective implements OnDestroy {
  /** Position in a group, used for the stagger delay. */
  readonly appReveal = input(0, {
    transform: (value: number | string) => (typeof value === 'string' ? Number(value) || 0 : value),
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;

  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      if (reduced || typeof IntersectionObserver === 'undefined') {
        return;
      }

      el.classList.add('reveal');
      el.style.setProperty('--reveal-delay', `${Math.min(this.appReveal(), 6) * 70}ms`);

      this.observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-visible');
            this.observer?.unobserve(entry.target);
          }
        },
        { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
      );
      this.observer.observe(el);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
