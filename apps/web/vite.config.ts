import path from 'path';
import fs from 'fs';
import { execFileSync } from 'node:child_process';
import { defineConfig, type Plugin, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import { buildContentSecurityPolicy } from './config/csp.ts';
import { resolveBuildTarget, type BuildTarget } from './config/buildTarget.ts';
import { manifest, workbox } from './config/pwa.ts';
import { vendorGroups } from './config/vendorChunks.ts';

function readGitOutput(args: string[]): string | null {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
  } catch {
    return null;
  }
}

/** Deterministic commit identity for diagnostics and exported reports (no PII or host clock). */
function resolveBuildMetadata(): { sha: string; date: string } {
  // Prefer the actual checked-out commit over GITHUB_SHA so workflows building another ref
  // (e.g. visual-snapshots targeting a historical SHA) identify the bundled source commit.
  const gitSha = readGitOutput(['rev-parse', '--short=7', 'HEAD']);
  const rawSha = gitSha || process.env.GITHUB_SHA?.slice(0, 7);
  const sha = rawSha && /^[0-9a-f]{7,12}$/i.test(rawSha) ? rawSha.toLowerCase() : 'dev';

  const rawDate = readGitOutput(['show', '-s', '--format=%cs', 'HEAD']);
  const date = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : 'unknown';

  return { sha, date };
}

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
    const buildMeta = resolveBuildMetadata();
    return {
      root: path.resolve(import.meta.dirname),
      base: target.base,
      define: {
        __APP_BUILD_SHA__: JSON.stringify(buildMeta.sha),
        __APP_BUILD_DATE__: JSON.stringify(buildMeta.date),
      },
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
          registerType: 'prompt',
          injectRegister: false, // services/appUpdate.ts
          workbox,
          manifest,
        }),
      ] as PluginOption[],
      build: {
        outDir: target.outDir,
        // License texts of every bundled package; shown in the settings.
        license: { fileName: 'licenses/THIRD-PARTY-JAVASCRIPT.txt' },
        emptyOutDir: true,
        target: 'es2020',
        cssTarget: ['chrome111', 'safari16.4', 'firefox128'],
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
          /** Optional jsPDF rasterizers unused by pdfExportService.ts (vector jsPDF only; #237). */
          html2canvas: path.resolve(import.meta.dirname, 'config/unusedOptionalDepStub.ts'),
          canvg: path.resolve(import.meta.dirname, 'config/unusedOptionalDepStub.ts'),
        },
      },
    };
});
