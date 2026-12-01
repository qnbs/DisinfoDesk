/** Tabs of the settings page. The first one is shown if a stored tab no longer exists. */
export const SETTINGS_TABS = ['GENERAL', 'INTELLIGENCE', 'INTERFACE', 'PRIVACY', 'SYSTEM'] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
