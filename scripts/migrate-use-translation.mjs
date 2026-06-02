#!/usr/bin/env node
/**
 * One-off: migrate useLanguage().t.namespace.key → useTranslation() + t('namespace.key')
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const COMPONENTS = path.join(ROOT, 'apps/web/components');

const NS = [
  'a11y', 'authors', 'chat', 'common', 'dangerPage', 'dashboard', 'detail',
  'editor', 'help', 'layout', 'list', 'mediaPage', 'nav', 'onboarding',
  'satire', 'search', 'settings', 'vault', 'viralPage',
];

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith('.tsx')) acc.push(p);
  }
  return acc;
}

function migrateKeys(content) {
  // logic.t.namespace.path
  for (const ns of NS) {
    content = content.replace(
      new RegExp(`logic\\.t\\.${ns}\\.([a-zA-Z0-9_]+(?:\\.[a-zA-Z0-9_]+)*)`, 'g'),
      (_, p) => `logic.t('${ns}.${p}')`,
    );
  }

  // t.ns?.key || t.other.path
  content = content.replace(
    /t\.(a11y|chat)\?\.([a-zA-Z0-9_]+)\s*\|\|\s*t\.([a-zA-Z0-9_]+)\.([a-zA-Z0-9_.]+)/g,
    (_, ns1, k1, ns2, p2) =>
      `t('${ns1}.${k1}', { defaultValue: t('${ns2}.${p2}') })`,
  );

  // t.chat?.key || "fallback"
  content = content.replace(
    /t\.(chat|a11y)\?\.([a-zA-Z0-9_]+)\s*\|\|\s*"([^"]+)"/g,
    (_, ns, k, fb) => `t('${ns}.${k}', { defaultValue: '${fb}' })`,
  );

  // (t.detail as Record<string, unknown>).caseFile
  content = content.replace(
    /\(t\.detail as Record<string, unknown>\)\.caseFile/g,
    "t('detail.caseFile')",
  );

  // t.namespace.path — longest paths first via repeated NS-specific passes
  for (const ns of NS) {
    const re = new RegExp(`\\bt\\.${ns}\\.([a-zA-Z0-9_]+(?:\\.[a-zA-Z0-9_]+)*)`, 'g');
    content = content.replace(re, (_, p) => `t('${ns}.${p}')`);
  }

  return content;
}

function migrateHooks(content) {
  const hadUseLanguage = content.includes('useLanguage');

  // Split destructuring patterns
  content = content.replace(
    /const\s*\{\s*t,\s*language,\s*setLanguage\s*\}\s*=\s*useLanguage\(\)/g,
    'const { language, setLanguage } = useLanguage();\n  const { t } = useTranslation()',
  );
  content = content.replace(
    /const\s*\{\s*language,\s*t,\s*setLanguage\s*\}\s*=\s*useLanguage\(\)/g,
    'const { language, setLanguage } = useLanguage();\n  const { t } = useTranslation()',
  );
  content = content.replace(
    /const\s*\{\s*t,\s*language\s*\}\s*=\s*useLanguage\(\)/g,
    'const { language } = useLanguage();\n  const { t } = useTranslation()',
  );
  content = content.replace(
    /const\s*\{\s*language,\s*t\s*\}\s*=\s*useLanguage\(\)/g,
    'const { language } = useLanguage();\n  const { t } = useTranslation()',
  );
  content = content.replace(
    /const\s*\{\s*t\s*\}\s*=\s*useLanguage\(\)/g,
    'const { t } = useTranslation()',
  );
  content = content.replace(/\n\s*useLanguage\(\);\s*\n/g, '\n');

  const needsTranslation =
    content.includes('useTranslation()') || /\bt\('/.test(content);
  const stillNeedsLanguage = /\buseLanguage\(\)/.test(content);

  if (needsTranslation && !content.includes("from 'react-i18next'")) {
    const importLine = "import { useTranslation } from 'react-i18next';\n";
    const langImport = content.match(
      /import \{ useLanguage \} from ['"][^'"]+['"];\n/,
    );
    if (langImport) {
      content = content.replace(langImport[0], langImport[0] + importLine);
    } else if (content.includes("from 'react'")) {
      content = content.replace(
        /(import React[^\n]*\n)/,
        `$1${importLine}`,
      );
    } else {
      content = importLine + content;
    }
  }

  if (!stillNeedsLanguage && hadUseLanguage) {
    content = content.replace(
      /import \{ useLanguage \} from ['"][^'"]+['"];\n/g,
      '',
    );
  }

  return content;
}

let changed = 0;
for (const file of walk(COMPONENTS)) {
  const before = fs.readFileSync(file, 'utf8');
  if (!before.includes('useLanguage') && !/\bt\.(a11y|authors|chat|common|dangerPage|dashboard|detail|editor|help|layout|list|mediaPage|nav|onboarding|satire|search|settings|vault|viralPage)\./.test(before) && !before.includes('logic.t.')) {
    continue;
  }
  let after = migrateKeys(before);
  after = migrateHooks(after);
  if (after !== before) {
    fs.writeFileSync(file, after);
    console.log('updated:', path.relative(ROOT, file));
    changed++;
  }
}

console.log(`\nDone: ${changed} files updated`);
