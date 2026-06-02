import path from 'path';
import fs from 'fs';
import { defineConfig, type Plugin, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import { buildContentSecurityPolicy, PERMISSIONS_POLICY } from './config/csp';

/** Stable vendor chunk names for Rolldown `codeSplitting` (replaces deprecated manualChunks). */
function resolveVendorChunkName(id: string): string | null {
  if (!id.includes('node_modules')) return null;

  if (
    id.includes('react') ||
    id.includes('react-dom') ||
    id.includes('react-router') ||
    id.includes('react-redux') ||
    id.includes('@reduxjs') ||
    id.includes('redux-persist') ||
    id.includes('redux-undo') ||
    id.includes('react-error-boundary') ||
    id.includes('/redux/') ||
    id.includes('redux-thunk') ||
    id.includes('/scheduler/') ||
    id.includes('/immer/') ||
    id.includes('/reselect/') ||
    id.includes('use-sync-external-store') ||
    id.includes('es-toolkit')
  ) {
    return 'vendor-react';
  }

  if (id.includes('@google/genai') || id.includes('dompurify') || id.includes('zod')) {
    return 'vendor-ai';
  }

  if (
    id.includes('recharts') ||
    id.includes('d3-') ||
    id.includes('victory-vendor') ||
    id.includes('decimal.js-light') ||
    id.includes('eventemitter3') ||
    id.includes('tiny-invariant') ||
    id.includes('clsx')
  ) {
    return 'vendor-charts';
  }

  if (
    id.includes('jspdf') ||
    id.includes('html2canvas') ||
    id.includes('fflate') ||
    id.includes('canvg') ||
    id.includes('css-line-break')
  ) {
    return 'vendor-pdf';
  }

  if (id.includes('@xenova/transformers') || id.includes('onnxruntime')) {
    return 'vendor-transformers';
  }

  return null;
}

/** GitHub Pages project path (repo name), unabhängig vom Shell-CWD. */
const ghPagesBase = '/DisinfoDesk/';

/** Inject Content-Security-Policy meta tag in production builds only */
function cspPlugin(): Plugin {
  return {
    name: 'html-csp',
    transformIndexHtml(html, ctx) {
      if (ctx.server) return html; // skip in dev
      const csp = buildContentSecurityPolicy();
      return html.replace(
        '<!-- Security Headers -->',
        `<!-- Content Security Policy -->\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <meta http-equiv="Permissions-Policy" content="${PERMISSIONS_POLICY}" />\n    <meta http-equiv="X-Permitted-Cross-Domain-Policies" content="none" />\n\n    <!-- Security Headers -->`
      );
    },
  };
}

/** Copy extra static assets to dist/ */
function copyStaticAssetsPlugin(): Plugin {
  return {
    name: 'copy-static-assets',
    closeBundle() {
      const filesToCopy = [
        { src: '404.html', dest: '404.html' },
        { src: 'robots.txt', dest: 'robots.txt' },
        { src: 'sitemap.xml', dest: 'sitemap.xml' },
      ];
      filesToCopy.forEach(({ src, dest }) => {
        const srcPath = path.resolve(__dirname, src);
        const destPath = path.resolve(__dirname, 'dist', dest);
        const destDir = path.dirname(destPath);
        if (fs.existsSync(srcPath)) {
          if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
          fs.copyFileSync(srcPath, destPath);
          console.log(`✓ ${src} copied to dist/`);
        }
      });
    },
  };
}

export default defineConfig(() => {
    return {
      root: path.resolve(__dirname),
      base: ghPagesBase,
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [
        cspPlugin(),
        copyStaticAssetsPlugin(),
        tailwindcss(),
        react(),
        visualizer({
          filename: 'dist/bundle-stats.html',
          gzipSize: true,
          brotliSize: true,
          open: false,
        }),
        VitePWA({
          registerType: 'autoUpdate',
          injectRegister: 'auto',
          workbox: {
            globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
            navigateFallback: 'index.html',
            navigateFallbackDenylist: [/^\/api\//],
            cleanupOutdatedCaches: true,
            clientsClaim: true,
            skipWaiting: true,
            runtimeCaching: [
              // Google Fonts stylesheets
              {
                urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'google-fonts-stylesheets',
                  expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
                  cacheableResponse: { statuses: [0, 200] },
                },
              },
              // Google Fonts webfont files
              {
                urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'google-fonts-webfonts',
                  expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
                  cacheableResponse: { statuses: [0, 200] },
                },
              },
              // Images
              {
                urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|avif|ico)$/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'images-cache',
                  expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 60 },
                  cacheableResponse: { statuses: [0, 200] },
                },
              },
              // AI API calls — never cache
              {
                urlPattern: /^https:\/\/(generativelanguage\.googleapis\.com|api\.x\.ai|api\.anthropic\.com)\/.*/i,
                handler: 'NetworkOnly',
                options: { cacheName: 'ai-api' },
              },
              // Hugging Face model files for Transformers.js local fallback — cache for offline use
              {
                urlPattern: /^https:\/\/(huggingface\.co|cdn-lfs\.huggingface\.co|cdn-lfs-us-1\.huggingface\.co)\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'transformers-models',
                  expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 30 },
                  cacheableResponse: { statuses: [0, 200] },
                  matchOptions: { ignoreSearch: true },
                },
              },
            ],
          },
          manifest: {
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
            id: 'disinfodesk-v3',
            dir: 'ltr',
            lang: 'de',
            categories: ['education', 'reference', 'news'],
            handle_links: 'preferred',
            prefer_related_applications: false,
            launch_handler: { client_mode: 'navigate-existing' },
            icons: [
              { src: 'public/icons/icon.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'any' },
              { src: 'public/icons/icon-maskable.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'maskable' },
              { src: 'public/icons/icon-192.png', type: 'image/png', sizes: '192x192', purpose: 'any' },
              { src: 'public/icons/icon-512.png', type: 'image/png', sizes: '512x512', purpose: 'any' },
              { src: 'public/icons/icon-maskable-512.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
            ],
            screenshots: [
              {
                src: 'public/icons/icon.svg',
                sizes: '1280x720', type: 'image/svg+xml', form_factor: 'wide',
                label: 'Desktop Dashboard — Tactical Command Overview',
              },
              {
                src: 'public/icons/icon.svg',
                sizes: '720x1280', type: 'image/svg+xml', form_factor: 'narrow',
                label: 'Mobile Feed — On-the-Go Research',
              },
            ],
            shortcuts: [
              { name: 'Das Archiv', short_name: 'Archiv', description: 'Öffne die Theorien-Datenbank', url: './#/archive', icons: [{ src: 'public/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
              { name: 'KI Chat — Dr. Veritas', short_name: 'Dr. Veritas', description: 'Skeptischer KI-Debunk-Chat', url: './#/chat', icons: [{ src: 'public/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
              { name: 'Satire Generator', short_name: 'Satire', description: 'Didaktischer Kontrastmodus', url: './#/satire', icons: [{ src: 'public/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
              { name: 'Dashboard', short_name: 'Dashboard', description: 'Tactical Command Overview', url: './', icons: [{ src: 'public/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
            ],
            protocol_handlers: [{ protocol: 'web+disinfo', url: './#/archive/%s' }],
            share_target: {
              action: './#/editor', method: 'POST', enctype: 'multipart/form-data',
              params: { title: 'title', text: 'text', url: 'url' },
            },
            file_handlers: [{
              action: './#/editor',
              accept: { 'application/json': ['.json', '.theory'] },
            }],
            related_applications: [],
            scope_extensions: [{ origin: 'https://qnbs.github.io' }],
          },
          devOptions: {
            enabled: true,
            type: 'module',
          },
        }),
      ] as PluginOption[],
      build: {
        target: 'es2020',
        minify: true,
        sourcemap: false,
        cssCodeSplit: true,
        chunkSizeWarningLimit: 250,
        rolldownOptions: {
          output: {
            entryFileNames: 'assets/[name]-[hash].js',
            chunkFileNames: 'assets/[name]-[hash].js',
            assetFileNames: 'assets/[name]-[hash][extname]',
            codeSplitting: {
              groups: [
                {
                  name: (id) => resolveVendorChunkName(id),
                  test: (id) => id.includes('node_modules'),
                },
              ],
            },
          },
        },
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
          /** Workspace package stub (siehe packages/ui) — CSS @import @domain/ui/theme.css */
          '@domain/ui': path.resolve(__dirname, '../../packages/ui/src'),
        },
      },
    };
});
