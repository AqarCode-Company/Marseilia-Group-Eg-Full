import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { IconComponent } from './icon.component';

/**
 * The icon set is the thing that keeps every screen on one drawing language, so what is worth
 * asserting is the contract a screen depends on: the icon it asked for is the icon that renders,
 * it comes at one of the three designed sizes, and it stays out of the screen reader's way unless
 * it is the only thing carrying the meaning.
 */
async function render(inputs: { name: 'house' | 'search' | 'chevron-down'; size?: 'sm' | 'md' | 'lg'; label?: string }) {
  const fixture = TestBed.createComponent(IconComponent);
  fixture.componentRef.setInput('name', inputs.name);
  if (inputs.size) fixture.componentRef.setInput('size', inputs.size);
  if (inputs.label) fixture.componentRef.setInput('label', inputs.label);
  fixture.detectChanges();
  // ng-icons inserts the drawing into the element after the first change detection pass.
  await new Promise((resolve) => setTimeout(resolve));
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, svg: host.querySelector('svg') };
}

describe('the icon', () => {
  it('draws the icon it was asked for, on the set 24px grid', async () => {
    const { svg } = await render({ name: 'search' });
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg?.querySelectorAll('path, circle, rect, line').length).toBeGreaterThan(0);
  });

  it('keeps the set own stroke weight instead of taking one from the screen', async () => {
    const { svg } = await render({ name: 'chevron-down' });
    expect(svg?.getAttribute('style')).toContain('stroke-width:var(--ng-icon__stroke-width, 2)');
    expect(svg?.getAttribute('fill')).toBe('none');
    expect(svg?.getAttribute('stroke')).toBe('currentColor');
  });

  it('sizes itself from the three steps, never from a number in a template', async () => {
    const medium = await render({ name: 'search' });
    expect((medium.host.querySelector('ng-icon') as HTMLElement).style.getPropertyValue('--ng-icon__size')).toBe('1.25rem');

    const large = await render({ name: 'search', size: 'lg' });
    expect((large.host.querySelector('ng-icon') as HTMLElement).style.getPropertyValue('--ng-icon__size')).toBe('1.5rem');
  });

  it('hides itself from the screen reader when a word beside it carries the meaning', async () => {
    const { host } = await render({ name: 'search' });
    const icon = host.querySelector('ng-icon') as HTMLElement;
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('role')).toBeNull();
  });

  it('names itself when it stands alone', async () => {
    const { host } = await render({ name: 'search', label: 'بحث' });
    const icon = host.querySelector('ng-icon') as HTMLElement;
    expect(icon.getAttribute('aria-hidden')).toBeNull();
    expect(icon.getAttribute('role')).toBe('img');
    expect(icon.getAttribute('aria-label')).toBe('بحث');
  });
});
