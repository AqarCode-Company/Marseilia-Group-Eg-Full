import { Directive, ElementRef, OnDestroy, afterNextRender, inject, input } from '@angular/core';

/**
 * Counts a number up from zero the first time it comes into view, so a row of figures lands
 * instead of appearing. Under prefers-reduced-motion, or without IntersectionObserver, the final
 * number is written straight away.
 */
@Directive({ selector: '[appCountUp]' })
export class CountUpDirective implements OnDestroy {
  /** The number to arrive at. */
  readonly appCountUp = input(0);
  /** How long the count takes, in milliseconds. */
  readonly appCountUpDuration = input(1100);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;
  private frame = 0;

  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement;
      const target = this.appCountUp();
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      if (reduced || typeof IntersectionObserver === 'undefined' || target === 0) {
        el.textContent = String(target);
        return;
      }

      el.classList.add('counter');
      el.textContent = '0';
      // If the section is never scrolled into view within a couple of seconds, the figure is
      // written anyway: a visitor must never be left looking at a zero.
      const fallback = window.setTimeout(() => {
        if (el.textContent === '0') el.textContent = String(target);
      }, 2500);
      this.observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            this.observer?.unobserve(entry.target);
            window.clearTimeout(fallback);
            this.run(target);
          }
        },
        { threshold: 0.4 },
      );
      this.observer.observe(el);
    });
  }

  private run(target: number): void {
    const el = this.host.nativeElement;
    const duration = Math.max(200, this.appCountUpDuration());
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    if (this.frame) cancelAnimationFrame(this.frame);
  }
}
