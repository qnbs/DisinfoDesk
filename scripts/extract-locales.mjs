/**
 * One-off extractor: reads translations.ts and writes apps/web/locales/{de,en}/*.json
 * Run: node scripts/extract-locales.mjs
 */
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'apps/web/locales');

// Dynamic import of TS via Vite's ssr - use vitest's vite-node if needed
const { createServer } = await import('vite');
const vite = await createServer({
  configFile: path.join(root, 'apps/web/vite.config.ts'),
  server: { middlewareMode: true },
});
const mod = await vite.ssrLoadModule(path.join(root, 'apps/web/utils/translations.ts'));
await vite.close();

const { translations } = mod;

for (const lang of ['de', 'en']) {
  const langDir = path.join(outDir, lang);
  fs.mkdirSync(langDir, { recursive: true });
  for (const [ns, value] of Object.entries(translations[lang])) {
    const file = path.join(langDir, `${ns}.json`);
    fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
  }
  console.log(`Wrote ${Object.keys(translations[lang]).length} namespaces for ${lang}`);
}
