import { describe, it, expect } from 'vitest';
import { buildContentSecurityPolicy } from '../../config/csp';
import nginxHeaders from '../../../../nginx/security-headers.conf?raw';

describe('buildContentSecurityPolicy', () => {
  it('includes core directives and AI provider hosts', () => {
    const csp = buildContentSecurityPolicy();

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain('generativelanguage.googleapis.com');
    expect(csp.match(/wss:\/\/[^\s;]+/g)).toEqual(['wss://generativelanguage.googleapis.com']);
    expect(csp).toContain('api.x.ai');
    expect(csp).toContain('api.anthropic.com');
    // Every host here is one that a script in the app could send data to.
    expect([...csp.matchAll(/https:\/\/[^\s;]+/g)].map(([host]) => host)).toEqual([
      'https://generativelanguage.googleapis.com', 'https://api.x.ai', 'https://api.anthropic.com', 'https://openrouter.ai',
    ]);
    expect(csp).toContain('upgrade-insecure-requests');
  });

  it('loads styles, fonts and images from the app only', () => {
    const csp = buildContentSecurityPolicy();
    expect(csp).toContain("style-src 'self';");
    expect(csp).toContain("font-src 'self';");
    expect(csp).toContain("img-src 'self' data: blob:;");
  });

  // Anything here would be requested before the user has agreed to anything (#166).
  it('references no third-party assets in markup, styles or components', () => {
    const files = import.meta.glob(['../../index.html', '../../*.css', '../../components/**/*.tsx', '../../../../packages/ui/src/*.css'], {
      query: '?raw', import: 'default', eager: true,
    }) as Record<string, string>;
    expect(Object.keys(files).length).toBeGreaterThan(30);
    const remote = /(?:url\(\s*['"]?|@import\s+['"]|<(?:link|img|script)\b[^>]*(?:src|href)=["'])https?:\/\/(?!qnbs\.github\.io)/;
    expect(Object.entries(files).filter(([, text]) => remote.test(text)).map(([path]) => path)).toEqual([]);
  });

  it('ships the license of every bundled font', () => {
    const shipped = import.meta.glob('../../public/licenses/*-OFL.txt', { query: '?raw', import: 'default', eager: true });
    const original = import.meta.glob('../../../../node_modules/@fontsource-variable/*/LICENSE', {
      query: '?raw', import: 'default', eager: true,
    });
    expect(Object.values(shipped).sort()).toEqual(Object.values(original).sort());
    expect(Object.keys(shipped)).toHaveLength(3);
  });

  it('adds dev connect hosts when includeDevConnect is true', () => {
    const csp = buildContentSecurityPolicy({ includeDevConnect: true });

    expect(csp).toContain('ws://0.0.0.0:*');
    expect(csp).toContain('http://0.0.0.0:*');
  });

  // Only a response header works; browsers ignore Permissions-Policy in a meta tag.
  it('limits browser features in the container header and leaves voice chat usable', () => {
    for (const directive of ['camera=()', 'geolocation=()', 'payment=()', 'microphone=(self)']) {
      expect(nginxHeaders).toContain(directive);
    }
  });
});
