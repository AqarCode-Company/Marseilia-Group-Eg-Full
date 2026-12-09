import { originFromHeaders } from './app-origin';

function headers(values: Record<string, string>) {
  return (name: string): string | null => values[name] ?? null;
}

describe('originFromHeaders', () => {
  it('uses the forwarded host over the rewritten Host header', () => {
    const origin = originFromHeaders(
      headers({ 'x-forwarded-host': 'marseilia-gp.runasp.net', host: 'localhost:41829' }),
    );
    expect(origin).toBe('https://marseilia-gp.runasp.net');
  });

  it('keeps plain http when the proxy says the request was plain http', () => {
    const origin = originFromHeaders(
      headers({ 'x-forwarded-host': 'marseilia-gp.runasp.net', 'x-forwarded-proto': 'http' }),
    );
    expect(origin).toBe('http://marseilia-gp.runasp.net');
  });

  it('refuses a loopback host and falls back to the configured origin', () => {
    const origin = originFromHeaders(headers({ host: 'localhost:41829' }), 'https://marseilia.example.test');
    expect(origin).toBe('https://marseilia.example.test');
  });

  it('refuses a private address', () => {
    expect(originFromHeaders(headers({ host: '10.0.1.7:8080' }))).toBeNull();
    expect(originFromHeaders(headers({ host: '192.168.1.20' }))).toBeNull();
  });

  it('publishes nothing when there is no host and nothing configured', () => {
    expect(originFromHeaders(headers({}))).toBeNull();
  });

  it('strips a trailing slash from the configured origin', () => {
    expect(originFromHeaders(headers({}), 'https://site.test/')).toBe('https://site.test');
  });
});
