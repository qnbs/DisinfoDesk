// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import tauriConfig from '../../../../src-tauri/tauri.conf.json';

const read = (file: string) => readFileSync(resolve(__dirname, '../../../../src-tauri', file));

/** PNG: signature (8), IHDR length and type (8), width, height, bit depth, color type. */
function pngHeader(file: string) {
  const data = read(file);
  return {
    signature: data.subarray(0, 8).toString('hex'),
    width: data.readUInt32BE(16),
    height: data.readUInt32BE(20),
    bitDepth: data[24],
    colorType: data[25],
  };
}

describe('desktop icons', () => {
  // Tauri loads them as 8-bit RGBA and panics on startup if there are more bytes per pixel.
  it.each([['32x32.png', 32], ['128x128.png', 128], ['128x128@2x.png', 256], ['icon.png', 1024]])(
    '%s is an 8-bit RGBA PNG of %i pixels',
    (name, size) => {
      expect(pngHeader(`icons/${name}`)).toEqual({
        signature: '89504e470d0a1a0a', width: size, height: size, bitDepth: 8, colorType: 6,
      });
    },
  );

  it('uses real container formats for macOS and Windows', () => {
    expect(read('icons/icon.icns').subarray(0, 4).toString('latin1')).toBe('icns');
    expect(read('icons/icon.ico').subarray(0, 4).toString('hex')).toBe('00000100');
  });

  it('lists only icons that exist', () => {
    for (const icon of tauriConfig.bundle.icon) expect(read(icon).length).toBeGreaterThan(0);
  });
});
