import { isAllowedRedirect, matchesRedirect } from './redirect-uri.js';

describe('redirect-uri', () => {
  it('acepta los conectores de ChatGPT', () => {
    for (const path of [
      'connector_platform_oauth_redirect',
      'connector/oauth/a-B_1',
    ])
      expect(isAllowedRedirect(`https://chatgpt.com/${path}`)).toBe(true);
  });

  it('acepta los conectores de Gemini', () => {
    for (const path of ['r/gemini-app', 'a/123456', 'r/proyecto/callback'])
      expect(
        isAllowedRedirect(
          `https://oauth-redirect.googleusercontent.com/${path}`,
        ),
      ).toBe(true);
  });

  it('acepta Claude y programas locales', () => {
    expect(isAllowedRedirect('https://claude.ai/api/mcp/auth_callback')).toBe(
      true,
    );
    expect(isAllowedRedirect('http://localhost:3118/callback')).toBe(true);
  });

  it('rechaza otros sitios y trucos', () => {
    for (const uri of [
      'https://evil.com/callback',
      'https://chatgpt.com/aip/g-123/oauth/callback',
      'https://chatgpt.com/connector/oauth/../../aip/x',
      'https://chatgpt.com.evil.com/connector/oauth/x',
      'cursor://anysphere.cursor-mcp/oauth/callback',
      'https://claude.ai.evil.com/callback',
      'https://oauth-redirect.googleusercontent.com/otra/x',
      'https://oauth-redirect.googleusercontent.com/r/../../x',
      'https://oauth-redirect.googleusercontent.com/r/x?next=https://evil.com',
      'https://oauth-redirect-sandbox.googleusercontent.com/r/x',
      'https://evil.googleusercontent.com/r/x',
      'https://oauth-redirect.googleusercontent.com.evil.com/r/x',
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
