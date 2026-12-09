import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminApiService } from '@marseilia/data-access';
import { MediaManagerPage } from './media-manager.page';

/**
 * Two contracts on this screen are easy to break without noticing. The reorder request has to carry
 * every photo id, because the server refuses a partial order, and the cover is whichever id comes
 * first. And a file the server would refuse has to be refused here with a reason, so the office is
 * not told a photo uploaded when it never left the browser.
 */
function media(id: number, order: number) {
  return {
    id,
    url: `https://cdn.example/${id}.webp`,
    altAr: null,
    sortOrder: order,
    isPrimary: order === 0,
    width: 1600,
    height: 900,
  };
}

function setup() {
  const items = [media(1, 0), media(2, 1), media(3, 2)];
  const api = {
    getProperty: vi.fn(() => of({ id: 12, referenceCode: 'MLH-000142', titleAr: 'شقة' })),
    listMedia: vi.fn(() => of(items)),
    reorderMedia: vi.fn((_id: number, ids: number[]) => of(ids.map((id, i) => media(id, i)))),
    uploadMedia: vi.fn(() => of(media(9, 3))),
    deleteMedia: vi.fn(() => of(undefined)),
    setMediaAlt: vi.fn(() => of(items)),
  };

  TestBed.configureTestingModule({
    imports: [MediaManagerPage],
    providers: [{ provide: AdminApiService, useValue: api }, provideRouter([])],
  });

  const fixture = TestBed.createComponent(MediaManagerPage);
  fixture.componentRef.setInput('id', '12');
  fixture.detectChanges();
  return { fixture, api };
}

function bigJpeg(name: string): File {
  const file = new File(['x'], name, { type: 'image/jpeg' });
  Object.defineProperty(file, 'size', { value: 9 * 1024 * 1024 });
  return file;
}

describe('the media manager', () => {
  it('sends every photo id when the cover changes, with the new cover first', () => {
    const { fixture, api } = setup();

    fixture.componentInstance.makeCover(2);
    fixture.detectChanges();

    expect(api.reorderMedia).toHaveBeenCalledWith(12, [3, 1, 2]);
  });

  it('refuses a photo over the server limit here, and says why instead of uploading it', () => {
    const { fixture, api } = setup();
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', { value: [bigJpeg('big.jpg')] });

    fixture.componentInstance.onFiles({ target: input } as unknown as Event);
    fixture.detectChanges();

    expect(api.uploadMedia).not.toHaveBeenCalled();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('أكبر من ٨ ميجا');
  });
});
