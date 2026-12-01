/**
 * Build-target contract. Every distribution channel is built for exactly one target:
 *
 * | Target  | Command                  | Base           | Output         | Served by                  |
 * | ------- | ------------------------ | -------------- | -------------- | -------------------------- |
 * | pages   | `pnpm run build`         | `/DisinfoDesk/`| `dist`         | GitHub Pages, dev, preview |
 * | root    | `pnpm run build:root`    | `/`            | `dist-root`    | Docker/nginx, any web root |
 * | desktop | `pnpm run build:desktop` | `/`            | `dist-desktop` | Tauri asset protocol       |
 *
 * The target is selected with Vite's `--mode`, which works the same on all platforms.
 */
export type BuildTargetName = 'pages' | 'root' | 'desktop';

export interface BuildTarget {
  readonly name: BuildTargetName;
  readonly base: string;
  readonly outDir: string;
  /** Service worker and web manifest. The desktop app ships its assets in the binary. */
  readonly pwa: boolean;
  /** Inject the CSP as a meta tag. Desktop gets its CSP from tauri.conf.json instead. */
  readonly metaCsp: boolean;
  /**
   * Always served over HTTPS. Elsewhere upgrade-insecure-requests would break the app: the
   * container speaks plain HTTP, and Tauri uses http://tauri.localhost on Windows.
   */
  readonly httpsOnly: boolean;
  /** Files copied into the output for this target only: path in apps/web, path in the output. */
  readonly staticFiles: ReadonlyArray<readonly [source: string, destination: string]>;
}

const TARGETS: Record<BuildTargetName, BuildTarget> = {
  pages: {
    name: 'pages', base: '/DisinfoDesk/', outDir: 'dist', pwa: true, metaCsp: true, httpsOnly: true,
    staticFiles: [['404.html', '404.html'], ['robots.txt', 'robots.txt'], ['sitemap.xml', 'sitemap.xml']],
  },
  root: {
    name: 'root', base: '/', outDir: 'dist-root', pwa: true, metaCsp: true, httpsOnly: false,
    staticFiles: [],
  },
  desktop: {
    name: 'desktop', base: '/', outDir: 'dist-desktop', pwa: false, metaCsp: false, httpsOnly: false,
    // Only the desktop app contains Rust code.
    staticFiles: [['licenses-desktop/THIRD-PARTY-RUST.txt', 'licenses/THIRD-PARTY-RUST.txt']],
  },
};

/** Vite's own modes keep building the Pages target. */
const PAGES_MODES: ReadonlySet<string> = new Set(['pages', 'production', 'development', 'test']);

export function resolveBuildTarget(mode: string): BuildTarget {
  if (PAGES_MODES.has(mode)) return TARGETS.pages;
  if (mode === 'root' || mode === 'desktop') return TARGETS[mode];
  throw new Error(`Unknown build target "${mode}". Use pages, root or desktop.`);
}
