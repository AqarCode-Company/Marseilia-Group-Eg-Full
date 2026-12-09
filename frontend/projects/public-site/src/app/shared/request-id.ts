/**
 * A correlation id for a request, on any host.
 *
 * `crypto.randomUUID` only exists in a secure context, and this site is served over plain http on
 * some hosts, where the call throws and takes the submit handler with it: the button sat on
 * "Sending..." and nothing ever reached the server. The id is a label for a conversation with the
 * office, not a secret, so the fallback only has to be unique enough to find the request again.
 */
export function newRequestId(): string {
  const api = typeof crypto === 'undefined' ? undefined : crypto;

  if (api && typeof api.randomUUID === 'function') return api.randomUUID();

  if (api && typeof api.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    api.getRandomValues(bytes);
    return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
