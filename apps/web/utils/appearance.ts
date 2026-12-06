import type { AppearancePreference } from '@/types';

export type ResolvedAppearance = Exclude<AppearancePreference, 'system'>;

export const APPEARANCE_PREFERENCE_KEY = 'disinfodesk:appearance-preference';
export const APPEARANCE_THEME_COLORS: Record<ResolvedAppearance, string> = {
  dark: '#020617',
  light: '#f5f7fb',
};

export function resolveAppearance(preference: AppearancePreference, systemPrefersDark: boolean): ResolvedAppearance {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light';
  return preference;
}

/** Apply a resolved preference to the document without inline styles, so the desktop CSP stays effective. */
export function applyAppearance(preference: AppearancePreference, systemPrefersDark: boolean): ResolvedAppearance {
  const appearance = resolveAppearance(preference, systemPrefersDark);
  const root = document.documentElement;
  const previous = root.dataset.appearance;
  const isLiveSwitch = Boolean(previous && previous !== appearance);

  if (isLiveSwitch) root.dataset.appearanceSwitching = 'true';
  root.dataset.appearance = appearance;
  if (isLiveSwitch) {
    // Force a single synchronous style flush while transitions are suspended so Chromium
    // never stalls oklch↔hex custom-property color transitions mid-switch (#189).
    void root.offsetHeight;
    delete root.dataset.appearanceSwitching;
  }

  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) themeColor.content = APPEARANCE_THEME_COLORS[appearance];
  return appearance;
}

/** Apply the document theme and follow operating-system changes only while System is selected. */
export function observeAppearance(preference: AppearancePreference): () => void {
  const systemPreference = window.matchMedia?.('(prefers-color-scheme: dark)');
  const apply = () => applyAppearance(preference, systemPreference?.matches ?? false);

  apply();
  if (preference !== 'system' || !systemPreference) return () => undefined;
  if (systemPreference.addEventListener) {
    systemPreference.addEventListener('change', apply);
    return () => systemPreference.removeEventListener('change', apply);
  }
  systemPreference.addListener(apply);
  return () => systemPreference.removeListener(apply);
}

/** Mirror explicit preferences to Tauri window chrome; `null` makes Tauri follow the OS. */
export async function syncNativeAppearance(preference: AppearancePreference): Promise<void> {
  if (!('__TAURI_INTERNALS__' in window)) return;
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  await getCurrentWindow().setTheme(preference === 'system' ? null : preference);
}
