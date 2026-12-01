/** A setting that changes nothing is a false promise (F-25). */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@/config/system';

const web = resolve(__dirname, '../..');
const FOLDERS = ['components', 'contexts', 'services', 'utils', 'store'];
/** Where a setting is defined, stored and edited. None of these gives it an effect. */
const NO_EFFECT = /^(components\/settings\/|store\/(slices\/settingsSlice|migrations\/))/;

const files = FOLDERS.flatMap((folder) =>
  (readdirSync(resolve(web, folder), { recursive: true }) as string[]).filter((file) => /\.tsx?$/.test(file)).map((file) => `${folder}/${file.replaceAll('\\', '/')}`));
const consumers = [...files.filter((file) => !NO_EFFECT.test(file)), 'App.tsx'].map((file) => readFileSync(resolve(web, file), 'utf-8'));

describe('settings', () => {
  it.each(Object.keys(DEFAULT_SETTINGS))('%s has an effect', (key) => {
    const read = new RegExp(`settings\\??\\.(config\\??\\.)?${key}\\b|\\{[^{}]*\\b${key}\\b[^{}]*\\}\\s*=\\s*(settings|useSettings)`);
    // Functions that take the settings may call them config; request options are called so, too.
    const readFromConfig = new RegExp(`config\\.${key}\\b`);
    expect(consumers.some((source) => read.test(source) || (source.includes('config: AppSettings') && readFromConfig.test(source)))).toBe(true);
  });
});
