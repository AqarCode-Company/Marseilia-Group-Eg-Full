import { describe, expect, it } from 'vitest';
import { sanitizeBlockHtml } from './sanitize-block-html';

describe('sanitizeBlockHtml', () => {
  it('leaves a clean body exactly as it is', () => {
    const clean = '<h3>لماذا مرسيليا</h3><p>نبني على <strong>أرقام</strong> حقيقية.</p><ul><li>أولاً</li><li>ثانياً</li></ul>';
    expect(sanitizeBlockHtml(clean)).toBe(clean);
  });

  it('drops a script tag with its content, not just the tag', () => {
    const dirty = '<p>قبل</p><script>alert("x")</script><p>بعد</p>';
    const clean = sanitizeBlockHtml(dirty);
    expect(clean).not.toContain('script');
    expect(clean).not.toContain('alert');
    expect(clean).toContain('قبل');
    expect(clean).toContain('بعد');
  });

  it('drops event handler attributes and every other attribute', () => {
    const clean = sanitizeBlockHtml('<p onclick="steal()" style="color:red">نص</p>');
    expect(clean).toBe('<p>نص</p>');
  });

  it('keeps a link only when its href is http, https, mailto or site-relative', () => {
    expect(sanitizeBlockHtml('<p><a href="https://example.com">خارجي</a></p>')).toContain(
      'href="https://example.com"',
    );
    expect(sanitizeBlockHtml('<p><a href="/properties">داخلي</a></p>')).toContain('href="/properties"');

    const hostile = sanitizeBlockHtml('<p><a href="javascript:alert(1)">اضغط</a></p>');
    expect(hostile).not.toContain('javascript');
    expect(hostile).toContain('اضغط');
  });

  it('keeps the heading level the stored bodies already use', () => {
    expect(sanitizeBlockHtml('<h2>بيع عقار</h2>')).toBe('<h2>بيع عقار</h2>');
    expect(sanitizeBlockHtml('<h3>عنوان</h3>')).toBe('<h3>عنوان</h3>');
  });

  it('unwraps tags outside the allowlist and keeps their words', () => {
    const clean = sanitizeBlockHtml('<div><span>كلمة</span><h1>عنوان كبير</h1></div>');
    expect(clean).toBe('كلمةعنوان كبير');
  });

  it('returns an empty string for an empty value', () => {
    expect(sanitizeBlockHtml(null)).toBe('');
    expect(sanitizeBlockHtml('   ')).toBe('');
  });

  it('survives a real block: heading, paragraph and a ten-item list keep their structure', () => {
    const items = Array.from({ length: 10 }, (_, index) => `<li>بند رقم ${index + 1}</li>`).join('');
    const body = `<h3>مشروعات المجموعة</h3><p>المشروعات اللي المجموعة اشتغلت عليها في المحلة وسيدي سالم.</p><ul>${items}</ul>`;
    const clean = sanitizeBlockHtml(body);
    expect(clean).toBe(body);
    expect(clean.match(/<li>/g)?.length).toBe(10);
    expect(clean.length).toBeGreaterThan(200);
  });
});
