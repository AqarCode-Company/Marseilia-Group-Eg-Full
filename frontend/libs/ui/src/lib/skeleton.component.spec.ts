import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { SkeletonComponent } from './skeleton.component';

describe('SkeletonComponent', () => {
  it('draws a placeholder at the default height', async () => {
    const fixture = TestBed.createComponent(SkeletonComponent);
    await fixture.whenStable();
    const box = (fixture.nativeElement as HTMLElement).querySelector('div');
    expect(box?.style.height).toBe('1rem');
    expect(box?.className).toContain('animate-pulse');
  });

  it('takes the height it is given', async () => {
    const fixture = TestBed.createComponent(SkeletonComponent);
    fixture.componentRef.setInput('height', '3.5rem');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('div')?.style.height).toBe('3.5rem');
  });
});
