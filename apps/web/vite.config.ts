import path from 'path';
import fs from 'fs';
import { defineConfig, type Plugin, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import { buildContentSecurityPolicy } from './config/csp';
import { resolveBuildTarget, type BuildTarget } from './config/buildTarget';
import { IMAGE_CACHE } from './config/storageNames';
import { vendorGroups } from './config/vendorChunks';

/** Inject Content-Security-Policy meta tag in production builds only */
function cspPlugin(target: BuildTarget): Plugin {
  return {
    name: 'html-csp',
    transformIndexHtml(html, ctx) {
      if (ctx.server || !target.metaCsp) return html; // skip in dev and on desktop
      const csp = buildContentSecurityPolicy({ delivery: 'meta', upgradeInsecure: target.httpsOnly });
      return html.replace(
        '<!-- Security Headers -->',
        `<!-- Content Security Policy -->\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />\n\n    <!-- Security Headers -->`
      );
    },
  };
}

/** Copy extra static assets to dist/ */
function copyStaticAssetsPlugin(target: BuildTarget): Plugin {
  return {
    name: 'copy-static-assets',
    closeBundle() {
      target.staticFiles.forEach(([src, dest]) => {
        const srcPath = path.resolve(import.meta.dirname, src);
        const destPath = path.resolve(import.meta.dirname, target.outDir, dest);
        const destDir = path.dirname(destPath);
        if (fs.existsSync(srcPath)) {
          if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
          fs.copyFileSync(srcPath, destPath);
          console.log(`✓ ${src} copied to ${target.outDir}/`);
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
    const target = resolveBuildTarget(mode);
    return {
      root: path.resolve(import.meta.dirname),
      base: target.base,
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [
        cspPlugin(target),
        copyStaticAssetsPlugin(target),
        tailwindcss(),
        react(),
        process.env.npm_lifecycle_event === 'build:analyze' && visualizer({ filename: 'dist/bundle-stats.html', gzipSize: true, brotliSize: true }),
        VitePWA({
          disable: !target.pwa,
          registerType: 'autoUpdate',
          injectRegister: 'auto',
          workbox: {
            globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}', 'licenses/*.txt'],
            navigateFallback: 'index.html',
            navigateFallbackDenylist: [/^\/api\//],
            cleanupOutdatedCaches: true,
            clientsClaim: true,
            skipWaiting: true,
            runtimeCaching: [
              // Images
              {
                urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|avif|ico)$/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: IMAGE_CACHE,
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
              { src: 'icons/icon.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'any' },
              { src: 'icons/icon-maskable.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'maskable' },
              { src: 'icons/icon-192.png', type: 'image/png', sizes: '192x192', purpose: 'any' },
              { src: 'icons/icon-512.png', type: 'image/png', sizes: '512x512', purpose: 'any' },
              { src: 'icons/icon-maskable-512.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
            ],
            shortcuts: [
              { name: 'Das Archiv', short_name: 'Archiv', description: 'Öffne die Theorien-Datenbank', url: './#/archive', icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
              { name: 'KI Chat — Dr. Veritas', short_name: 'Dr. Veritas', description: 'Skeptischer KI-Debunk-Chat', url: './#/chat', icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
              { name: 'Satire Generator', short_name: 'Satire', description: 'Didaktischer Kontrastmodus', url: './#/satire', icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
              { name: 'Dashboard', short_name: 'Dashboard', description: 'Tactical Command Overview', url: './', icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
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
        }),
      ] as PluginOption[],
      build: {
        outDir: target.outDir,
        // License texts of every bundled package; shown in the settings.
        license: { fileName: 'licenses/THIRD-PARTY-JAVASCRIPT.txt' },
        emptyOutDir: true,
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
              groups: vendorGroups,
            },
          },
        },
      },
      resolve: {
        alias: {
          '@': path.resolve(import.meta.dirname, '.'),
          /** Workspace package stub (siehe packages/ui) — CSS @import @domain/ui/theme.css */
          '@domain/ui': path.resolve(import.meta.dirname, '../../packages/ui/src'),
        },
      },
    };
});
