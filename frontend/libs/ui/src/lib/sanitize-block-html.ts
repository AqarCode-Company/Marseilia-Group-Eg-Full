/**
 * What a content block's body may contain, and nothing else.
 *
 * The block body is stored as HTML and rendered straight into a public page, so whatever the
 * editor produces is published. The allowlist is deliberately tiny - the four things the toolbar
 * can make, plus the inline emphasis that pasting brings - and every tag outside it is unwrapped
 * rather than kept, so a paste from Word loses its markup but not its words.
 *
 * Attributes are dropped except a safe `href` on a link. A link that is not http, https, mailto or
 * a site-relative path loses its href and keeps its text.
 *
 * This runs on save, not on display. Angular's own sanitiser still runs at render time as the
 * second layer; neither replaces the other.
 */

const ALLOWED = new Set(['P', 'H2', 'H3', 'UL', 'OL', 'LI', 'STRONG', 'EM', 'BR', 'A']);

/** Elements whose content is thrown away with the tag: unwrapping these would publish the code. */
const DROPPED_WITH_CONTENT = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE']);

function safeHref(value: string): string | null {
  const href = value.trim();
  if (!href) return null;
  if (href.startsWith('/') || href.startsWith('#')) return href;
  const lower = href.toLowerCase();
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('mailto:')) {
    return href;
  }
  return null;
}

function clean(node: Node, doc: Document): Node[] {
  if (node.nodeType === 3) {
    return [doc.createTextNode(node.nodeValue ?? '')];
  }
  if (node.nodeType !== 1) return [];

  const element = node as Element;
  const tag = element.tagName.toUpperCase();
  if (DROPPED_WITH_CONTENT.has(tag)) return [];

  const children = Array.from(element.childNodes).flatMap((child) => clean(child, doc));
  if (!ALLOWED.has(tag)) return children;

  const kept = doc.createElement(tag.toLowerCase());
  if (tag === 'A') {
    const href = safeHref(element.getAttribute('href') ?? '');
    if (href) {
      kept.setAttribute('href', href);
      kept.setAttribute('rel', 'noopener noreferrer');
    }
  }
  for (const child of children) kept.appendChild(child);
  return [kept];
}

/** Returns the body with only the allowed tags, attributes and links left in it. */
export function sanitizeBlockHtml(html: string | null | undefined): string {
  const source = (html ?? '').trim();
  if (!source) return '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<body>${source}</body>`, 'text/html');
  const body = doc.body;
  const output = Array.from(body.childNodes).flatMap((node) => clean(node, doc));
  const container = doc.createElement('div');
  for (const node of output) container.appendChild(node);
  return container.innerHTML.trim();
}
