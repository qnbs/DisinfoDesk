import { describe, expect, it } from 'vitest';

const modules = import.meta.glob(['../../**/*.{ts,tsx}', '!../../**/{node_modules,dist*,__tests__,e2e}/**'], {
  query: '?raw', import: 'default', eager: true,
}) as Record<string, string>;

describe('imports on case-insensitive file systems', () => {
  // On macOS and Windows, './common' inside Common.tsx resolves to Common.tsx itself
  // instead of common/index.ts, and the build fails there only.
  it('no module imports a path that differs from its own name only by case', () => {
    const offenders = Object.entries(modules).flatMap(([path, code]) => {
      const ownName = path.replace(/^.*\/|\.tsx?$/g, '').toLowerCase();
      const siblings = [...code.matchAll(/(?:from|import)\s*\(?\s*['"]\.\/([^'"/]+)['"]/g)].map(([, name]) => name.toLowerCase());
      return siblings.includes(ownName) ? [path] : [];
    });
    expect(Object.keys(modules).length).toBeGreaterThan(50);
    expect(offenders).toEqual([]);
  });
});
