import { isAllowedRedirect, matchesRedirect } from './redirect-uri.js';

describe('redirect-uri', () => {
  it('acepta Claude y programas locales', () => {
    expect(isAllowedRedirect('https://claude.ai/api/mcp/auth_callback')).toBe(
      true,
    );
    expect(isAllowedRedirect('http://localhost:3118/callback')).toBe(true);
  });

  it('rechaza otros sitios y trucos', () => {
    for (const uri of [
      'https://evil.com/callback',
      'https://claude.ai.evil.com/callback',
      'https://claude.ai@evil.com/callback',
      'http://claude.ai/callback',
      'https://claude.ai:8443/callback',
      'javascript:alert(1)',
      'https://localhost/callback',
      'no-es-url',
      undefined,
    ])
      expect(isAllowedRedirect(uri)).toBe(false);
  });

  it('solo en local se permite otro puerto', () => {
    expect(
      matchesRedirect('http://localhost:5000/callback', [
        'http://localhost:3118/callback',
      ]),
    ).toBe(true);
    expect(
      matchesRedirect('http://localhost:5000/otra', [
        'http://localhost:3118/callback',
      ]),
    ).toBe(false);
    expect(
      matchesRedirect('https://claude.ai/otra', ['https://claude.ai/callback']),
    ).toBe(false);
  });
});
