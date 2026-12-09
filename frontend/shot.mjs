import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
const root = '/tmp/m2/frontend/dist/dashboard/browser';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon' };
const server = createServer(async (req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  for (const c of [p, join(p, 'index.html'), '/index.html']) {
    try { const b = await readFile(join(root, c)); res.writeHead(200, { 'content-type': types[extname(c)] ?? 'application/octet-stream' }); return res.end(b); } catch {}
  }
  res.writeHead(404); res.end('nf');
});
await new Promise((r) => server.listen(4400, r));

const rows = [
  { id: 1, key: 'services.sale', locale: 'ar', title: null, bodyHtml: '<h2>بيع عقار</h2><p>تسعير مبني على صفقات فعلية في نفس الشارع.</p>', isPublished: true, verificationStatus: 'Confirmed', updatedAtUtc: '2026-12-09T10:00:00Z' },
  { id: 2, key: 'services.sale', locale: 'en', title: null, bodyHtml: '<h2>Selling</h2><p>Priced on real deals on the same street.</p>', isPublished: true, verificationStatus: 'Probable', updatedAtUtc: '2026-12-09T10:00:00Z' },
  { id: 3, key: 'about.intro', locale: 'ar', title: 'من نحن', bodyHtml: '<p>مرسيليا جروب، فرع من مجموعة عاملة في العقارات.</p>', isPublished: true, verificationStatus: 'Observed', updatedAtUtc: '2026-12-09T10:00:00Z' },
  { id: 4, key: 'services.rent', locale: 'ar', title: null, bodyHtml: '<h2>تأجير</h2><p>إيجار سكني وتجاري، بعقد موثق.</p>', isPublished: false, verificationStatus: 'Unverified', updatedAtUtc: '2026-12-09T10:00:00Z' },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.route('**/api/v1/**', async (route) => {
  const url = route.request().url();
  const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  if (url.includes('/auth/refresh')) return json({ accessToken: 'stub-token', expiresIn: 3600 });
  if (url.includes('/auth/me')) return json({ id: 1, fullName: 'مالك العقارات', email: 'owner@marseilia.com', roles: ['Owner'], permissions: ['settings.manage', 'properties.read', 'leads.read', 'reports.read'], mustChangePassword: false, agentId: null });
  if (url.includes('/admin/content-blocks')) return json(rows);
  if (url.includes('/reports') || url.includes('/today')) return json({});
  return json([]);
});
await page.goto('http://localhost:4400/content', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1500);
await page.screenshot({ path: '/downloads/content-blocks-1280.png', fullPage: true });
const dir = await page.evaluate(() => document.documentElement.dir);
const title = await page.evaluate(() => document.querySelector('h1')?.textContent);
console.log('dir', dir, 'h1', title);
await page.setViewportSize({ width: 390, height: 900 });
await page.waitForTimeout(400);
await page.screenshot({ path: '/downloads/content-blocks-390.png', fullPage: true });
const overflow = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
console.log('390', JSON.stringify(overflow));
await browser.close(); server.close();
