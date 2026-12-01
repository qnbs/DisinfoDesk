import { describe, it, expect } from 'vitest';
import { buildContentSecurityPolicy } from '../../config/csp';
import nginxHeaders from '../../../../nginx/security-headers.conf?raw';

describe('buildContentSecurityPolicy', () => {
  it('includes core directives and AI provider hosts', () => {
    const csp = buildContentSecurityPolicy();

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain('generativelanguage.googleapis.com');
    expect(csp).toContain('api.x.ai');
    expect(csp).toContain('api.anthropic.com');
    expect(csp).toContain('huggingface.co');
    expect(csp).toContain('upgrade-insecure-requests');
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
