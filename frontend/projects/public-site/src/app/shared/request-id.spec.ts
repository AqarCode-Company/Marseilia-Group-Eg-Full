import { afterEach, describe, expect, it, vi } from 'vitest';
import { newRequestId } from './request-id';

describe('newRequestId', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses randomUUID when the host is a secure context and the API exists', () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'from-random-uuid' });

    expect(newRequestId()).toBe('from-random-uuid');
  });

  it('still returns an id when randomUUID is missing, which is every plain-http host', () => {
    // A plain-http page has crypto, but not randomUUID: the call that used to throw here took the
    // submit handler with it, so the form never sent anything.
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(7);
        return bytes;
      },
    });

    const id = newRequestId();
    expect(id).toHaveLength(32);
    expect(id).toMatch(/^[0-9a-f]{32}$/);
  });

  it('falls back again when there is no crypto object at all', () => {
    vi.stubGlobal('crypto', undefined);

    expect(newRequestId()).toMatch(/^req-\d+-[0-9a-f]+$/);
  });
});
