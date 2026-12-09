/**
 * Egyptian numbers only. The API normalises to E.164 (+20...); the client does the
 * same so a person can type "01066675512", "0106 667 5512" or "+20 106 667 5512"
 * and get the same lead, not three duplicates.
 */

const MOBILE = /^(?:\+?20|0)?1[0125]\d{8}$/;
const LANDLINE = /^(?:\+?20|0)?(?:2|3|4[0-9]|5[0-9]|6[0-9]|8[0-9]|9[0-9])\d{6,7}$/;

export function normalizeEgyptianPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^\d+]/g, '');
  if (!digits) return null;
  const withoutPlus = digits.replace(/^\+/, '');
  const local = withoutPlus.startsWith('20')
    ? withoutPlus.slice(2)
    : withoutPlus.startsWith('0')
      ? withoutPlus.slice(1)
      : withoutPlus;
  if (!/^[1-9]\d{7,9}$/.test(local)) return null;
  return `+20${local}`;
}

export function isEgyptianMobile(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const value = raw.trim();
  return MOBILE.test(value) || MOBILE.test(value.replace(/[^\d+]/g, ''));
}

export function isEgyptianLandline(raw: string | null | undefined): boolean {
  if (!raw) return false;
  return LANDLINE.test(raw.replace(/[^\d+]/g, ''));
}

/** "+201066675512" -> "010 6667 5512": the shape people dial. */
export function formatEgyptianPhone(raw: string | null | undefined): string {
  const normalized = normalizeEgyptianPhone(raw);
  if (!normalized) return raw?.trim() ?? '';
  const local = normalized.slice(3);
  if (local.length === 10) return `0${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  return `0${local}`;
}

export function whatsappUrl(phone: string | null | undefined, message: string): string | null {
  const normalized = normalizeEgyptianPhone(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized.slice(1)}?text=${encodeURIComponent(message)}`;
}
