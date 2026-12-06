/** Text must be readable on every background of the app: WCAG 2 AA, 4.5:1 (#222). */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import colors from 'tailwindcss/colors';
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob('../../{components,contexts}/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const theme = readFileSync(resolve(__dirname, '../../../../packages/ui/src/theme.css'), 'utf8');
const appStyles = readFileSync(resolve(__dirname, '../../styles.css'), 'utf8');
const BASE_THEME = theme.match(/@theme\s*\{([\s\S]*?)^\}/m)?.[1] ?? '';
const DARK_THEME = theme.match(/:root\s*\{([^}]*)\}/)?.[1] ?? '';
const LIGHT_THEME = theme.match(/:root\[data-appearance='light'\]\s*\{([^}]*)\}/)?.[1] ?? '';

function cssValue(block: string, token: string): string {
  const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const value = block.match(new RegExp(`(?:^|\\n)\\s*${escapedToken}:\\s*([^;]+);`, 'i'))?.[1]?.trim();
  if (!value) throw new Error(`Missing theme token: ${token}`);
  return value;
}

function cssHex(block: string, token: string): string {
  const value = cssValue(block, token);
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`Theme token is not a hexadecimal colour: ${token}`);
  return value;
}

function compositeRgbToken(token: string, background: string): string {
  const match = /^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)$/i.exec(token);
  if (!match) throw new Error(`Expected an alpha RGB surface token, received: ${token}`);
  const foreground = match.slice(1, 4).map(Number);
  const backdrop = [1, 3, 5].map((index) => Number.parseInt(background.slice(index, index + 2), 16));
  const alpha = Number(match[4]);
  const channels = foreground.map((channel, index) => Math.round(channel * alpha + backdrop[index] * (1 - alpha)));
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

const ACCENTS = Object.fromEntries([...BASE_THEME.matchAll(/--color-(accent-[\w-]+):\s*(#[0-9a-f]{6})/gi)].map(([, name, hex]) => [name, hex]));
const LIGHT_ACCENT_CYAN = cssHex(LIGHT_THEME, '--color-accent-cyan');
const LIGHT_OPAQUE_SURFACES = [
  ['canvas', cssHex(LIGHT_THEME, '--dd-color-canvas')],
  ['surface', cssHex(LIGHT_THEME, '--dd-color-surface')],
  ['raised surface', cssHex(LIGHT_THEME, '--dd-color-surface-raised')],
] as const;
const LIGHT_GLASS_SURFACES = ['--dd-color-glass', '--dd-color-glass-subtle'].flatMap((token) =>
  LIGHT_OPAQUE_SURFACES.map(([surface, background]) => [
    `${token} over ${surface}`,
    compositeRgbToken(cssValue(LIGHT_THEME, token), background),
  ] as const),
);
const LIGHT_SURFACES = [...LIGHT_OPAQUE_SURFACES, ...LIGHT_GLASS_SURFACES];
const PALETTE = colors as unknown as Record<string, Record<string, string> | string>;

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** Tailwind 4 gives its palette in OKLCH; the browser paints sRGB. */
function fromOklch(value: string): number[] {
  const match = /oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)/.exec(value);
  if (!match) throw new Error(`not an OKLCH colour: ${value}`);
  const [lightness, chroma, hue] = match.slice(1).map(Number);
  const l = lightness / 100;
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((c) => toGamma(Math.min(1, Math.max(0, c))));
}

const fromHex = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Gamma-encoded sRGB of a theme token, a default Tailwind token, or `#rrggbb`. */
function rgb(name: string, appearance: 'dark' | 'light' = 'dark'): number[] {
  if (name === 'white') return [1, 1, 1];
  if (name.startsWith('#')) return fromHex(name);
  if (ACCENTS[name]) return fromHex(ACCENTS[name]);
  const [family, shade] = name.split(/-(?=\d+$)/);
  const tones = PALETTE[family];
  if (typeof tones !== 'object' || !tones[shade]) throw new Error(`unknown colour: ${name}`);
  if (appearance === 'light') {
    const token = `--color-${family}-${shade}`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const themeValue = LIGHT_THEME.match(new RegExp(`(?:^|\\n)\\s*${token}:\\s*([^;]+);`, 'i'))?.[1]?.trim();
    if (themeValue && /^#[0-9a-f]{6}$/i.test(themeValue)) return fromHex(themeValue);
  }
  return fromOklch(tones[shade]);
}

const luminance = (c: number[]) => 0.2126 * toLinear(c[0]) + 0.7152 * toLinear(c[1]) + 0.0722 * toLinear(c[2]);
const contrastRatio = (foreground: string, background: string, appearance: 'dark' | 'light' = 'dark') => {
  const first = luminance(rgb(foreground, appearance));
  const second = luminance(rgb(background, appearance));
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};

/** The cards. The page behind them is darker, which helps light text, so this is the harder surface. */
const SURFACE = rgb('slate-900');

/**
 * Contrast of a text colour such as `red-400/80` on the cards, the opacity blended in. Null for colours darker than the
 * cards: those belong on light surfaces (buttons, the paper of the satire), where they are dark on light.
 */
function contrast(colour: string): number | null {
  const [name, percent] = colour.split('/');
  const alpha = percent ? Number(percent) / 100 : 1;
  const text = luminance(rgb(name).map((c, i) => alpha * c + (1 - alpha) * SURFACE[i]));
  const surface = luminance(SURFACE);
  return text <= surface ? null : (text + 0.05) / (surface + 0.05);
}

function contrastAgainstWhite(colour: string): number {
  return contrastRatio(colour, '#ffffff');
}

const COLOURED_TEXT = /(?<![\w-])(?:[\w-]+:)*text-((?:accent-[a-z]+|white|(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3})(?:\/\d+)?)(?![\w/-])/g;

/** Not text on a dark surface, so 4.5:1 does not apply. */
const EXEMPT: Record<string, string[]> = {
  // The robot of the empty chat, a decorative icon.
  'DebunkChat.tsx': ['accent-cyan/30', 'accent-cyan/50'],
  // The memo's stamp and the tabloid's masthead are printed on the light paper of the rendered artifacts.
  'generator/ArtifactRenderers.tsx': ['red-700'],
  // The memo's stamp and the tabloid's masthead are printed on the light paper of the silhouettes.
  'generator/ArtifactStage.tsx': ['red-700'],
};

describe('contrast', () => {
  // Measured on slate-950: slate-400 7.7, slate-500 4.2, slate-600 2.7. Lighter backgrounds make it worse.
  it.each(['text', 'placeholder'])('uses no gray for %s that is too dark', (kind) => {
    const tooDark = new RegExp(`(?<![\\w-])(?:[\\w-]+:)*${kind}-(?:slate|gray|zinc|neutral|stone)-(?:500|600|700)(?![\\w/-])`);
    expect(Object.entries(sources).filter(([, code]) => tooDark.test(code)).map(([path]) => path)).toEqual([]);
  });

  it('measures as axe does', () => {
    // The E2E run of #353: axe-core reported 4.21 for violet-500 (#8b5cf6) on slate-900 (#0f172b).
    expect(contrast('#8b5cf6')).toBeCloseTo(4.21, 2);
    expect(contrast('slate-950')).toBeNull();
  });

  it('keeps semantic and status foregrounds at 4.5:1 or better on light surfaces', () => {
    const lightForegrounds = [
      cssHex(LIGHT_THEME, '--dd-color-ink'),
      cssHex(LIGHT_THEME, '--dd-color-ink-muted'),
      cssHex(LIGHT_THEME, '--dd-color-ink-subtle'),
      LIGHT_ACCENT_CYAN,
      cssHex(LIGHT_THEME, '--color-accent-purple'),
      cssHex(LIGHT_THEME, '--color-accent-amber'),
      cssHex(LIGHT_THEME, '--color-danger-red'),
      cssHex(LIGHT_THEME, '--color-success-green'),
      cssHex(LIGHT_THEME, '--dd-tier-low'),
      cssHex(LIGHT_THEME, '--dd-tier-medium'),
      cssHex(LIGHT_THEME, '--dd-tier-high'),
      cssHex(LIGHT_THEME, '--dd-tier-extreme'),
      'red-700', 'orange-700', 'amber-700', 'yellow-700', 'lime-700', 'green-700', 'emerald-700',
      'teal-700', 'cyan-700', 'sky-700', 'blue-700', 'indigo-700', 'violet-700', 'purple-700',
      'fuchsia-700', 'pink-700', 'rose-700',
    ];
    const insufficient = lightForegrounds
      .flatMap((foreground) => LIGHT_SURFACES
        .map(([surface, background]) => ({ foreground, surface, ratio: contrastRatio(foreground, background, 'light') }))
        .filter(({ ratio }) => ratio < 4.5)
        .map(({ foreground, surface, ratio }) => `${foreground} on ${surface}: ${ratio.toFixed(2)}:1`));
    expect(insufficient).toEqual([]);
  });

  it('keeps archive tier labels readable on their actual tinted badge surfaces', () => {
    const tint = /\.appearance-tier-badge\s*\{[^}]*background-color:\s*color-mix\(in srgb, var\(--appearance-tier-ink\) ([\d.]+)%, var\(--dd-color-surface\)\)/.exec(theme);
    expect(tint).not.toBeNull();
    const alpha = Number(tint?.[1]) / 100;
    for (const [appearance, block] of [['Dark', DARK_THEME], ['Light', LIGHT_THEME]]) {
      const surface = rgb(cssHex(block, '--dd-color-surface'));
      for (const token of ['--dd-tier-low', '--dd-tier-medium', '--dd-tier-high', '--dd-tier-extreme', '--dd-color-ink-muted']) {
        const ink = rgb(cssHex(block, token));
        const fill = ink.map((channel, index) => channel * alpha + surface[index] * (1 - alpha));
        const values = [luminance(ink), luminance(fill)];
        const ratio = (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
        expect(ratio, `${appearance} archive badge ${token}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps white labels readable on saturated light-mode controls and gradients', () => {
    const saturatedSurfaces = [LIGHT_ACCENT_CYAN, ...[
      '--color-accent-purple', '--color-accent-amber', '--color-danger-red',
    ].map((token) => cssHex(LIGHT_THEME, token)), 'red-700', 'purple-700', 'blue-600'];
    const insufficient = saturatedSurfaces
      .map((colour) => `${colour}: ${contrastRatio('white', colour, 'light').toFixed(2)}:1`)
      .filter((result) => Number(result.split(': ')[1].replace(':1', '')) < 4.5);
    expect(insufficient).toEqual([]);
  });

  it('preserves readable semantic foregrounds on cyan controls in both appearances and hover states', () => {
    const theoryList = Object.entries(sources).find(([path]) => path.endsWith('/TheoryList.tsx'))?.[1] ?? '';
    const chatComposer = Object.entries(sources).find(([path]) => path.endsWith('/ChatComposer.tsx'))?.[1] ?? '';
    const simulation = Object.entries(sources).find(([path]) => path.endsWith('/SimulationStage.tsx'))?.[1] ?? '';
    const sharedButton = Object.entries(sources).find(([path]) => path.endsWith('/ui/common/primitives.tsx'))?.[1] ?? '';
    expect(theoryList).toContain('bg-accent-cyan appearance-cyan-control border-accent-cyan');
    expect(chatComposer).toContain('appearance-cyan-control appearance-cyan-send-control');
    expect(simulation).toContain('appearance-cyan-control border-accent-cyan bg-accent-cyan text-slate-950');
    expect(sharedButton).toContain("variant === 'primary' ? 'appearance-primary-control' : ''");
    const darkIsland = theme.match(/:root\[data-appearance='light'\] \.appearance-dark-island \{([^}]*)\}/)?.[1] ?? '';
    expect(theme).toContain('.appearance-cyan-control, .appearance-primary-control { color: var(--dd-color-on-cyan); }');
    expect(theme).toContain('.appearance-cyan-send-control:hover, .appearance-primary-control:hover { color: #020617; }');
    expect(contrastRatio(cssHex(DARK_THEME, '--dd-color-on-cyan'), cssHex(BASE_THEME, '--color-accent-cyan'))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#020617', 'cyan-400')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(cssHex(LIGHT_THEME, '--dd-color-on-cyan'), LIGHT_ACCENT_CYAN)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(cssHex(darkIsland, '--dd-color-on-cyan'), cssHex(darkIsland, '--color-accent-cyan'))).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps foregrounds dark on bright amber and emerald simulation controls', () => {
    const simulation = Object.entries(sources).find(([path]) => path.endsWith('/SimulationStage.tsx'))?.[1] ?? '';
    expect(simulation).toContain('appearance-dark-control border-amber-400 bg-amber-400 text-slate-950');
    expect(simulation).toContain('appearance-dark-control border-emerald-400 bg-emerald-400 text-slate-950');
    expect(simulation).toContain('appearance-dark-emerald-control border-emerald-400 bg-emerald-950/80 text-emerald-300');
    expect(theme).toContain(":root[data-appearance='light'] .appearance-dark-control { color: #020617; }");
    expect(theme).toContain(":root[data-appearance='light'] .appearance-dark-emerald-control { color: #ecfdf5; }");
    expect(contrastRatio('#020617', 'amber-400')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio('#020617', 'emerald-400')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio('#ecfdf5', '#33554d')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#ecfdf5', '#367061')).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps muted labels readable when increased contrast is enabled in Light mode', () => {
    expect(appStyles).toMatch(/\.text-slate-400,\s*\.text-slate-500\s*\{\s*color:\s*var\(--dd-color-ink-muted\)\s*!important;/);
    expect(theme).toContain('--dd-color-ink-muted: #33465f;');
    expect(contrastAgainstWhite(cssHex(LIGHT_THEME, '--dd-color-ink-muted'))).toBeGreaterThanOrEqual(4.5);
  });

  it('limits Light foreground remapping to light surfaces and marks dark overlays explicitly', () => {
    const remapStart = theme.indexOf('/* Light-surface foreground remaps');
    const remapEnd = theme.indexOf('/* `text-white` becomes readable ink', remapStart);
    const remappingLines = theme
      .slice(remapStart, remapEnd)
      .split('\n')
      .filter((line) => line.startsWith(":root[data-appearance='light']") && line.includes("[class*='text-"));
    expect(remappingLines.length).toBeGreaterThan(60);
    expect(remappingLines.every((line) => line.includes(':where(:not(.appearance-dark-island):not(.appearance-dark-island *))'))).toBe(true);
    expect(theme).toContain(":where(:not(.appearance-dark-island):not(.appearance-dark-island *))[class*='text-white']");

    const help = Object.entries(sources).find(([path]) => path.endsWith('/Help.tsx'))?.[1] ?? '';
    const theoryList = Object.entries(sources).find(([path]) => path.endsWith('/TheoryList.tsx'))?.[1] ?? '';
    expect(help).toContain('appearance-dark-island bg-slate-950 rounded-lg p-4 font-mono text-xs text-green-400');
    expect(theoryList).toContain('appearance-dark-island absolute top-3 right-3 p-2 rounded-full bg-black/80');
    expect(contrastRatio('green-400', cssHex(DARK_THEME, '--dd-color-canvas'))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(cssHex(DARK_THEME, '--dd-color-ink'), '#333333')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('red-500', '#333333')).toBeGreaterThanOrEqual(3);
  });

  it("keeps What's New accent controls readable over the translucent modal backdrop", () => {
    const whatsNew = Object.entries(sources).find(([path]) => path.endsWith('/WhatsNewModal.tsx'))?.[1] ?? '';
    expect(whatsNew.match(/whats-new-accent-control/g)).toHaveLength(2);
    expect(theme).toContain(":root[data-appearance='light'] .whats-new-accent-control { color: #075985; }");
    // The white panel over a 70% black scrim can composite to approximately #d8d8d8.
    expect(contrastRatio(cssHex(LIGHT_THEME, '--dd-color-focus'), '#d8d8d8')).toBeGreaterThanOrEqual(4.5);
  });

  it('uses the appearance-aware accent for a selected OmniSearch subtitle', () => {
    const omniSearch = Object.entries(sources).find(([path]) => path.endsWith('/OmniSearch.tsx'))?.[1] ?? '';
    expect(omniSearch).toContain("isSelected ? 'text-accent-cyan' : 'text-slate-400'");
    expect(contrastAgainstWhite(LIGHT_ACCENT_CYAN)).toBeGreaterThanOrEqual(4.5);
  });

  it('does not treat a translucent black modal backdrop as a dark text surface', () => {
    expect(theme).toContain("[class~='bg-black'] [class*='text-white']");
    expect(theme).not.toContain("[class*='bg-black'] [class*='text-white']");
  });

  // Until #353 a global rule painted every p, li and span light gray and so hid the colours; now they show (#302).
  it('gives coloured text at least 4.5:1 on the cards', () => {
    const tooFaint = Object.entries(sources).flatMap(([path, code]) => {
      const file = path.replace(/^\.\.\/\.\.\/(components|contexts)\//, '');
      return [...code.matchAll(COLOURED_TEXT)]
        .map(([, colour]) => colour)
        .filter((colour) => !EXEMPT[file]?.includes(colour))
        .filter((colour) => (contrast(colour) ?? Infinity) < 4.5)
        .map((colour) => `${file}: text-${colour} ${contrast(colour)?.toFixed(2)}`);
    });
    expect([...new Set(tooFaint)]).toEqual([]);
  });

  it('looks at all components', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(40);
  });

  it('suspends transitions during live appearance switches and remaps 200-shade editorial warnings in Light mode', () => {
    expect(theme).toContain(":root[data-appearance-switching='true'] *");
    expect(theme).toContain('transition-duration: 0s !important;');
    expect(theme).toContain("[class*='text-yellow-200']");
    expect(theme).toContain("[class*='text-amber-200']");
    expect(theme).not.toContain("[class*='text-red-200']");
    const ambience = Object.entries(sources).find(([path]) => path.endsWith('/layout/Ambience.tsx'))?.[1] ?? '';
    expect(ambience).toContain('var(--dd-color-canvas)');
    expect(ambience).not.toContain('#020617');
  });
});
