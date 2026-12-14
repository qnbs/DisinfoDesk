import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { manifest } from '@/config/pwa';
import {
  DEFAULT_LANGUAGE,
  DOCUMENT_TITLES,
  getDocumentTitle,
  parseSupportedLanguage,
  resolveBrowserLanguage,
  resolveInitialLanguage,
} from '@/utils/languageResolution';

const REPO_ROOT = resolve(__dirname, '../../../..');

describe('Canonical English-primary language resolution (#225, #220, #202)', () => {
  it('parses supported de/en BCP-47 tags and rejects unsupported values', () => {
    expect(parseSupportedLanguage('en')).toBe('en');
    expect(parseSupportedLanguage('en-US')).toBe('en');
    expect(parseSupportedLanguage(' EN-gb ')).toBe('en');
    expect(parseSupportedLanguage('de')).toBe('de');
    expect(parseSupportedLanguage('de-AT')).toBe('de');
    expect(parseSupportedLanguage('fr-FR')).toBeNull();
    expect(parseSupportedLanguage('')).toBeNull();
    expect(parseSupportedLanguage(null)).toBeNull();
  });

  it('resolves browser locales in priority order with canonical English fallback', () => {
    expect(DEFAULT_LANGUAGE).toBe('en');
    expect(resolveBrowserLanguage(['de-DE', 'en-US'])).toBe('de');
    expect(resolveBrowserLanguage(['en-US', 'de-DE'])).toBe('en');
    expect(resolveBrowserLanguage(['fr-FR', 'de-CH'])).toBe('de');
    expect(resolveBrowserLanguage(['fr-FR', 'ja-JP'])).toBe('en');
    expect(resolveBrowserLanguage([], 'de-AT')).toBe('de');
    expect(resolveBrowserLanguage([], 'es-ES')).toBe('en');
    expect(resolveBrowserLanguage([], undefined)).toBe('en');
  });

  it('prioritizes explicit stored preference over browser locale and falls back to English', () => {
    expect(resolveInitialLanguage({ storedPreference: 'de', browserLanguages: ['en-US'] })).toBe('de');
    expect(resolveInitialLanguage({ storedPreference: 'en', browserLanguages: ['de-DE'] })).toBe('en');
    expect(resolveInitialLanguage({ storedPreference: 'invalid', browserLanguages: ['de-DE'] })).toBe('de');
    expect(resolveInitialLanguage({ storedPreference: null, browserLanguages: ['fr-FR'] })).toBe('en');
  });

  it('returns localized document titles for English and German', () => {
    expect(getDocumentTitle('en')).toBe('DisinfoDesk: The Encyclopedia');
    expect(getDocumentTitle('de')).toBe('DisinfoDesk: Das Lexikon');
    expect(DOCUMENT_TITLES.en).toBe('DisinfoDesk: The Encyclopedia');
  });

  it('enforces canonical English on single-language static HTML, PWA manifest, metadata, and Tauri config', () => {
    const html = readFileSync(resolve(REPO_ROOT, 'apps/web/index.html'), 'utf-8');
    const metadata = JSON.parse(readFileSync(resolve(REPO_ROOT, 'apps/web/metadata.json'), 'utf-8')) as { description: string };
    const tauri = JSON.parse(readFileSync(resolve(REPO_ROOT, 'src-tauri/tauri.conf.json'), 'utf-8')) as {
      bundle: { shortDescription: string; longDescription: string };
    };

    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<title>DisinfoDesk: The Encyclopedia</title>');
    expect(html).toContain('An interactive compendium of modern myths and conspiracy theories');
    expect(html).toContain('JavaScript is required.');
    expect(html).not.toMatch(/Das Lexikon|Kompendium|JavaScript wird benötigt/);

    expect(manifest.lang).toBe('en');
    expect(manifest.name).toBe('DisinfoDesk: The Encyclopedia');
    expect(manifest.description).toContain('An interactive compendium of modern myths and conspiracy theories');
    expect(manifest.id).toBe('disinfodesk-v3');
    expect(manifest.scope).toBe('./');
    expect(manifest.start_url).toBe('./');
    expect(JSON.stringify(manifest)).not.toMatch(/[äöüÄÖÜß]|Das Lexikon|Kompendium|Übersicht|Behauptungen/);

    expect(metadata.description).toContain('An interactive compendium of modern myths and conspiracy theories');
    expect(tauri.bundle.shortDescription).toBe('An interactive compendium of modern myths and conspiracy theories');
    expect(tauri.bundle.longDescription).toContain('interactive compendium of modern myths and conspiracy theories');
  });
});
