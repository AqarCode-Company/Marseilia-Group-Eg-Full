import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PaginationComponent } from './pagination.component';

function render(page: number, totalPages: number, disabled = false) {
  const fixture = TestBed.createComponent(PaginationComponent);
  fixture.componentRef.setInput('page', page);
  fixture.componentRef.setInput('totalPages', totalPages);
  fixture.componentRef.setInput('disabled', disabled);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const buttons = host.querySelectorAll('button');
  return { fixture, host, buttons };
}

describe('marseilia-pagination', () => {
  it('shows nothing at all when there is a single page', () => {
    const { host } = render(1, 1);
    expect(host.querySelector('nav')).toBeNull();
  });

  it('names the page and the total in Arabic numerals', () => {
    const { host } = render(2, 7);
    const text = host.textContent ?? '';
    expect(text).toContain('صفحة');
    expect(text).toContain('٧');
    expect(text).toContain('٢');
  });

  it('asks for the neighbouring page and never walks off either end', () => {
    const { fixture, buttons } = render(2, 3);
    const asked: number[] = [];
    fixture.componentInstance.pageChange.subscribe((page) => asked.push(page));

    buttons[0].click();
    buttons[1].click();
    expect(asked).toEqual([1, 3]);

    fixture.componentInstance.step(-5);
    fixture.componentInstance.step(5);
    expect(asked).toEqual([1, 3]);
  });

  it('locks both ends while the next page loads, and at the edges', () => {
    const first = render(1, 4);
    expect(first.buttons[0].disabled).toBe(true);
    expect(first.buttons[1].disabled).toBe(false);

    const last = render(4, 4);
    expect(last.buttons[0].disabled).toBe(false);
    expect(last.buttons[1].disabled).toBe(true);

    const busy = render(2, 4, true);
    expect(busy.buttons[0].disabled).toBe(true);
    expect(busy.buttons[1].disabled).toBe(true);
  });
});
