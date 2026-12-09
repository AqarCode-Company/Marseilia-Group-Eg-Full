import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { NoticeComponent } from './notice.component';

/**
 * The one line a screen says. The tone has to carry both the border and the text colour, or a
 * refusal reads as a success on a screen that only changed one of them.
 */
function render(tone: 'success' | 'danger', message: string) {
  TestBed.configureTestingModule({ imports: [NoticeComponent] });
  const fixture = TestBed.createComponent(NoticeComponent);
  fixture.componentRef.setInput('tone', tone);
  fixture.componentRef.setInput('message', message);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('the notice line', () => {
  it('says a success in the success colours', () => {
    const host = render('success', 'الخبر اتنشر.');
    const box = host.querySelector('div')!;
    const text = host.querySelector('p')!;

    expect(text.textContent).toContain('الخبر اتنشر.');
    expect(box.className).toContain('border-s-success-600');
    expect(text.className).toContain('text-ink-800');
  });

  it('says a refusal in the danger colours, on both the border and the text', () => {
    const host = render('danger', 'الرابط مستخدم في خبر تاني');
    const box = host.querySelector('div')!;
    const text = host.querySelector('p')!;

    expect(box.className).toContain('border-s-danger-700');
    expect(text.className).toContain('text-danger-700');
  });
});
