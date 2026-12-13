/**
 * Web manifest and service worker. A capability may be listed only if the app handles it; browsers
 * offer it to the user otherwise and the content is lost (checked by `__tests__/pwa/pwa.test.ts`).
 */
import type { ManifestOptions, VitePWAOptions } from 'vite-plugin-pwa';
import { IMAGE_CACHE } from './storageNames.ts';

const SHORTCUT_ICONS = [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }];

export const manifest = {
  short_name: 'DisinfoDesk',
  name: 'DisinfoDesk: Das Lexikon',
  description: 'Ein interaktives Kompendium moderner Mythen, Verschwörungstheorien und urbaner Legenden mit KI-gestützter Analyse.',
  start_url: './',
  scope: './',
  display: 'standalone',
  display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
  theme_color: '#020617',
  background_color: '#020617',
  orientation: 'any',
  // The identity of installed apps. Changing it would install the app a second time.
  id: 'disinfodesk-v3',
  dir: 'ltr',
  lang: 'de',
  categories: ['education', 'reference'],
  launch_handler: { client_mode: 'navigate-existing' },
  icons: [
    { src: 'icons/icon.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'any' },
    { src: 'icons/icon-maskable.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'maskable' },
    { src: 'icons/icon-192.png', type: 'image/png', sizes: '192x192', purpose: 'any' },
    { src: 'icons/icon-512.png', type: 'image/png', sizes: '512x512', purpose: 'any' },
    { src: 'icons/icon-maskable-512.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
  ],
  shortcuts: [
    { name: 'Das Archiv', short_name: 'Archiv', description: 'Alle Einträge durchsuchen', url: './#/archive', icons: SHORTCUT_ICONS },
    { name: 'KI-Chat mit Dr. Veritas', short_name: 'Dr. Veritas', description: 'Behauptungen mit einer KI prüfen', url: './#/chat', icons: SHORTCUT_ICONS },
    { name: 'Satire-Generator', short_name: 'Satire', description: 'Gekennzeichnete Satire erzeugen', url: './#/satire', icons: SHORTCUT_ICONS },
    { name: 'Übersicht', short_name: 'Übersicht', description: 'Startseite', url: './', icons: SHORTCUT_ICONS },
  ],
} satisfies Partial<ManifestOptions>;

export const workbox = {
  cacheId: 'disinfodesk-v2',
  globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}', 'licenses/*.txt'],
  globIgnores: ['sw-integrity.js'],
  // Only treat genuinely content-hashed Vite bundles as immutable; unhashed assets/theme-bootstrap.js must get an MD5 revision (#210).
  dontCacheBustURLsMatching: /^assets\/(?!theme-bootstrap\.js$).*-[A-Za-z0-9_-]{8}\.(?:js|css|woff2)$/,
  importScripts: ['sw-integrity.js'],
  navigateFallback: 'index.html',
  navigateFallbackDenylist: [/^\/api\//],
  cleanupOutdatedCaches: true,
  // The first version makes a page available offline at once; later ones wait (services/appUpdate.ts).
  clientsClaim: true,
  skipWaiting: false,
  runtimeCaching: [
    {
      urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|avif|ico)$/i,
      handler: 'CacheFirst',
      options: {
        cacheName: IMAGE_CACHE,
        expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 60 },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    // Answers of AI providers are never cached.
    {
      urlPattern: /^https:\/\/(generativelanguage\.googleapis\.com|api\.x\.ai|api\.anthropic\.com)\/.*/i,
      handler: 'NetworkOnly',
      options: { cacheName: 'ai-api' },
    },
  ],
} satisfies VitePWAOptions['workbox'];
