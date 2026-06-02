import { describe, it, expect } from 'vitest';
import { buildContentSecurityPolicy, PERMISSIONS_POLICY } from '../../config/csp';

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

  it('exports a restrictive permissions policy', () => {
    expect(PERMISSIONS_POLICY).toContain('camera=()');
    expect(PERMISSIONS_POLICY).toContain('microphone=()');
  });
});
