import { describe, expect, it } from 'vitest';
import { resolveBuildTarget } from '@/config/buildTarget';
import { buildContentSecurityPolicy } from '@/config/csp';
import tauriConfig from '../../../../src-tauri/tauri.conf.json';
import tauriCargo from '../../../../src-tauri/Cargo.toml?raw';
import rootPackage from '../../../../package.json';

describe('build-target contract', () => {
  it.each(['pages', 'production', 'development', 'test'])('keeps the Pages base for mode %s', (mode) => {
    expect(resolveBuildTarget(mode)).toMatchObject({ name: 'pages', base: '/DisinfoDesk/', outDir: 'dist', pwa: true });
  });

  it('builds web-root and desktop targets for the root path', () => {
    expect(resolveBuildTarget('root')).toMatchObject({ base: '/', outDir: 'dist-root', pwa: true });
    expect(resolveBuildTarget('desktop')).toMatchObject({ base: '/', outDir: 'dist-desktop', pwa: false, metaCsp: false });
  });

  it('rejects unknown targets instead of silently building for Pages', () => {
    expect(() => resolveBuildTarget('tauri')).toThrow(/Unknown build target/);
  });

  it('keeps tauri.conf.json aligned with the desktop target', () => {
    const { build, app, $schema } = tauriConfig;
    expect(build.frontendDist).toBe(`../apps/web/${resolveBuildTarget('desktop').outDir}`);
    expect(new URL(build.devUrl).pathname).toBe(resolveBuildTarget('desktop').base);
    expect(build.beforeBuildCommand).toContain('build:desktop');
    expect(build.beforeDevCommand).toContain('dev:desktop');
    expect(new URL($schema).host).toBe('schema.tauri.app');
    expect(app.security.csp).toBe(buildContentSecurityPolicy({ upgradeInsecure: false }));
  });

  it('keeps one version across package.json, Cargo.toml and tauri.conf.json', () => {
    expect(tauriConfig.version).toBe(rootPackage.version);
    expect(tauriCargo).toContain(`version = "${rootPackage.version}"`);
  });

  it('upgrades insecure requests only where HTTPS is guaranteed', () => {
    expect(['pages', 'root', 'desktop'].filter((mode) => resolveBuildTarget(mode).httpsOnly)).toEqual(['pages']);
    expect(buildContentSecurityPolicy({ upgradeInsecure: false })).not.toContain('upgrade-insecure-requests');
  });

  it('omits frame-ancestors from the meta policy only', () => {
    expect(buildContentSecurityPolicy()).toContain("frame-ancestors 'none'");
    expect(buildContentSecurityPolicy({ delivery: 'meta' })).not.toContain('frame-ancestors');
  });
});
