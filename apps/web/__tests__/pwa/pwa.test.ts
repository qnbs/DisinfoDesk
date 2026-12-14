/** Web manifest, service worker and page: what they promise must exist. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { manifest, workbox } from '../../config/pwa';

const web = resolve(__dirname, '../..');
const read = (path: string) => readFileSync(resolve(web, path), 'utf-8');

/** The app's own sources, without tests. */
const sources = ['App.tsx', 'index.tsx', ...['components', 'contexts', 'services', 'store', 'utils'].flatMap((folder) =>
  (readdirSync(resolve(web, folder), { recursive: true }) as string[]).filter((file) => /\.tsx?$/.test(file)).map((file) => `${folder}/${file}`))]
  .map(read).join('\n');

describe('web manifest', () => {
  it('keeps the identity of installed apps', () => {
    expect(manifest).toMatchObject({ id: 'disinfodesk-v3', start_url: './', scope: './', display: 'standalone' });
  });

  // Browsers offer these to the user. Without code that receives the content, it is lost (F-11).
  it.each([
    ['share_target', /share[-_]?target/i],
    ['file_handlers', /launchQueue/],
    ['protocol_handlers', /web\+disinfo/],
    ['note_taking', /new[-_]?note/i],
    ['edge_side_panel', /side[-_]?panel/i],
    ['widgets', /widgetclick/],
  ])('lists %s only if the app handles it', (capability, handler) => {
    expect(capability in manifest && !handler.test(sources)).toBe(false);
  });

  // The origin of GitHub Pages belongs to several projects (D-1).
  it.each(['scope_extensions', 'handle_links', 'related_applications'])('does not extend the app beyond its folder (%s)', (key) => {
    expect(manifest).not.toHaveProperty(key);
  });

  it('refers to icons that exist, and to nothing on other hosts', () => {
    for (const { src } of [...manifest.icons, ...manifest.shortcuts.flatMap(({ icons }) => icons)]) {
      expect(existsSync(resolve(web, 'public', src)), src).toBe(true);
    }
    expect(JSON.stringify(manifest)).not.toMatch(/https?:/);
    expect(manifest.icons.map(({ purpose }) => purpose)).toEqual(expect.arrayContaining(['any', 'maskable']));
  });

  it('has shortcuts to pages that exist', () => {
    const routes = [...read('App.tsx').matchAll(/path: "([\w/:]+)"/g)].map(([, path]) => path);
    for (const { url } of manifest.shortcuts) {
      const [, route] = /^\.\/(?:#\/(\w+))?$/.exec(url)!;
      if (route) expect(routes).toContain(route);
    }
  });

  it('claims no more than the app does', () => {
    expect(JSON.stringify(manifest)).not.toMatch(/debunk|tactical|command|"news"/i);
  });
});

describe('service worker', () => {
  const config = read('vite.config.ts');

  it('lets new versions wait until somebody agrees (D-7)', () => {
    expect(workbox.skipWaiting).toBe(false);
    expect(config).toContain("registerType: 'prompt'");
    // Otherwise the plugin registers it a second time.
    expect(config).toContain('injectRegister: false');
    expect(read('index.tsx')).toContain('startServiceWorker();');
    expect(read('App.tsx')).toContain('<UpdateNotice />');
  });

  it('is replaced by nothing on the desktop', () => {
    expect(config).toContain('disable: !target.pwa');
  });

  it('cleans up outdated caches, assigns a revision to unhashed theme-bootstrap.js, and loads sw-integrity.js (#210)', () => {
    expect(workbox).toMatchObject({
      cacheId: 'disinfodesk-v2',
      cleanupOutdatedCaches: true,
      navigateFallback: 'index.html',
      importScripts: ['sw-integrity.js'],
    });
    expect(workbox.dontCacheBustURLsMatching.test('assets/theme-bootstrap.js')).toBe(false);
    expect(workbox.dontCacheBustURLsMatching.test('assets/models-BTqYnD75.js')).toBe(true);
    expect(existsSync(resolve(web, 'public/sw-integrity.js'))).toBe(true);
  });

  // Fonts are part of the bundle; caching them from a third party would mean requesting them (#166).
  it('caches images of the app only, under a name that is ours', () => {
    const caching = workbox.runtimeCaching.filter(({ handler }) => handler !== 'NetworkOnly');
    expect(caching.map(({ options }) => options.cacheName)).toEqual(['disinfodesk-images']);
    expect(JSON.stringify(workbox.runtimeCaching.map(({ urlPattern }) => urlPattern.source))).not.toMatch(/fonts|gstatic/);
  });

  it.each([
    'https://generativelanguage.googleapis.com/v1beta/models',
    'https://api.x.ai/v1/chat/completions',
    'https://api.anthropic.com/v1/messages',
  ])('never caches %s', (url) => {
    const rule = workbox.runtimeCaching.find(({ urlPattern }) => urlPattern.test(url));
    expect(rule?.handler).toBe('NetworkOnly');
  });
});

describe('index.html meta tags', () => {
  let html: string;

  beforeEach(() => {
    html = readFileSync(resolve(__dirname, '../../index.html'), 'utf-8');
  });

  it('has no CDN icon references', () => {
    expect(html).not.toContain('flaticon');
    expect(html).not.toContain('cdn-icons-png');
  });

  it('has apple-touch-icon', () => {
    expect(html).toContain('apple-touch-icon');
  });

  it('has theme-color meta', () => {
    expect(html).toContain('theme-color');
  });

  it('has og:title meta', () => {
    expect(html).toContain('og:title');
  });

  it('has viewport meta for mobile', () => {
    expect(html).toContain('viewport');
    expect(html).toContain('width=device-width');
  });
});
