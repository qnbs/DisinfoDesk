import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import type { TFunction } from 'i18next';
import {
  Activity, Brain, Copy, Cpu, Download, FileText, Film, Layout,
  MessageSquare, RefreshCw, RotateCcw, Save, Shield, Skull, Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { SettingsTab } from '../config/settingsTabs';
import type { VaultTab } from '../utils/vaultRecords';
import { useRegisterContextualCommands, type ContextualCommand } from '../utils/contextualCommands';

function useLatestCallback<Args extends unknown[]>(fn: (...args: Args) => void): (...args: Args) => void {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: Args) => {
    ref.current(...args);
  }, []);
}

interface TabCommandSpec<T extends string> {
  readonly tab: T;
  readonly id: string;
  readonly titleKey: string;
  readonly aliases: readonly string[];
  readonly icon: LucideIcon;
  readonly order: number;
}

interface BuildTabCommandsInput<T extends string> {
  readonly specs: readonly TabCommandSpec<T>[];
  readonly activeTab: string;
  readonly subtitle: string;
  readonly t: TFunction;
  readonly onSelect: (tab: T) => void;
}

function buildTabCommands<T extends string>({
  specs, activeTab, subtitle, t, onSelect,
}: BuildTabCommandsInput<T>): ContextualCommand[] {
  return specs.map((spec) => ({
    id: spec.id,
    title: t(spec.titleKey),
    subtitle,
    aliases: spec.aliases,
    icon: spec.icon,
    isCurrent: activeTab === spec.tab,
    order: spec.order,
    execute: () => onSelect(spec.tab),
  }));
}

const VAULT_TAB_SPECS: readonly TabCommandSpec<VaultTab>[] = [
  { tab: 'ANALYSES', id: 'ctx-vault-analyses', titleKey: 'search.context.vaultAnalyses', aliases: ['analyses', 'analysen', 'dossiers', 'theories', 'vault', 'tresor'], icon: FileText, order: 10 },
  { tab: 'MEDIA', id: 'ctx-vault-media', titleKey: 'search.context.vaultMedia', aliases: ['media', 'medien', 'film', 'vault', 'tresor'], icon: Film, order: 11 },
  { tab: 'CHATS', id: 'ctx-vault-chats', titleKey: 'search.context.vaultChats', aliases: ['chats', 'debunk', 'veritas', 'dialog', 'vault', 'tresor'], icon: MessageSquare, order: 12 },
  { tab: 'SATIRES', id: 'ctx-vault-satires', titleKey: 'search.context.vaultSatires', aliases: ['satire', 'satires', 'generator', 'specimens', 'vault', 'tresor'], icon: Skull, order: 13 },
];

const SETTINGS_TAB_SPECS: readonly TabCommandSpec<SettingsTab>[] = [
  { tab: 'GENERAL', id: 'ctx-settings-general', titleKey: 'search.context.settingsGeneral', aliases: ['general', 'allgemein', 'settings', 'einstellungen'], icon: Cpu, order: 10 },
  { tab: 'INTELLIGENCE', id: 'ctx-settings-intelligence', titleKey: 'search.context.settingsIntelligence', aliases: ['intelligence', 'ai', 'ki', 'provider', 'api', 'key', 'ollama', 'gemini'], icon: Brain, order: 11 },
  { tab: 'INTERFACE', id: 'ctx-settings-interface', titleKey: 'search.context.settingsInterface', aliases: ['interface', 'appearance', 'darstellung', 'theme', 'motion', 'contrast'], icon: Layout, order: 12 },
  { tab: 'PRIVACY', id: 'ctx-settings-privacy', titleKey: 'search.context.settingsPrivacy', aliases: ['privacy', 'datenschutz', 'data', 'consent', 'sovereignty'], icon: Shield, order: 13 },
  { tab: 'SYSTEM', id: 'ctx-settings-system', titleKey: 'search.context.settingsSystem', aliases: ['system', 'diagnostics', 'diagnose', 'logs', 'pwa'], icon: Activity, order: 14 },
];

export interface GeneratorCommandsInput {
  readonly t: TFunction;
  readonly hasResult: boolean;
  readonly isFabricating: boolean;
  readonly onLoadSpecimen: () => void;
  readonly onCopy: () => void;
  readonly onExportTxt: () => void;
  readonly onSave: () => void;
  readonly onReset: () => void;
}

interface GeneratorResultCommandInput {
  readonly subtitle: string;
  readonly t: TFunction;
  readonly onCopy: () => void;
  readonly onExportTxt: () => void;
  readonly onSave: () => void;
  readonly onReset: () => void;
}

function buildGeneratorResultCommands({
  subtitle, t, onCopy, onExportTxt, onSave, onReset,
}: GeneratorResultCommandInput): ContextualCommand[] {
  return [
    {
      id: 'ctx-generator-copy',
      title: t('search.context.copyOutput'),
      subtitle,
      aliases: ['copy', 'kopieren', 'clipboard', 'zwischenablage', 'text'],
      icon: Copy,
      order: 11,
      execute: onCopy,
    },
    {
      id: 'ctx-generator-export',
      title: t('search.context.exportSatireTxt'),
      subtitle,
      aliases: ['export', 'download', 'txt', 'speichern', 'herunterladen'],
      icon: Download,
      order: 12,
      execute: onExportTxt,
    },
    {
      id: 'ctx-generator-save',
      title: t('search.context.saveToVault'),
      subtitle,
      aliases: ['save', 'vault', 'tresor', 'speichern', 'archive'],
      icon: Save,
      order: 13,
      execute: onSave,
    },
    {
      id: 'ctx-generator-reset',
      title: t('search.context.resetGenerator'),
      subtitle,
      aliases: ['reset', 'clear', 'zuruecksetzen', 'leeren'],
      icon: RotateCcw,
      order: 14,
      execute: onReset,
    },
  ];
}

export function useGeneratorRouteCommands({
  t, hasResult, isFabricating, onLoadSpecimen, onCopy, onExportTxt, onSave, onReset,
}: GeneratorCommandsInput): void {
  const stableLoadSpecimen = useLatestCallback(onLoadSpecimen);
  const stableCopy = useLatestCallback(onCopy);
  const stableExportTxt = useLatestCallback(onExportTxt);
  const stableSave = useLatestCallback(onSave);
  const stableReset = useLatestCallback(onReset);

  const commands = useMemo<ContextualCommand[]>(() => {
    const subtitle = t('nav.generator');
    const items: ContextualCommand[] = [];
    if (!isFabricating) {
      items.push({
        id: 'ctx-generator-specimen',
        title: t('search.context.loadSpecimen'),
        subtitle,
        aliases: ['specimen', 'beispiel', 'offline', 'sample', 'demo', 'satire', 'generator'],
        icon: Sparkles,
        order: 10,
        execute: stableLoadSpecimen,
      });
    }
    if (hasResult) {
      items.push(...buildGeneratorResultCommands({
        subtitle,
        t,
        onCopy: stableCopy,
        onExportTxt: stableExportTxt,
        onSave: stableSave,
        onReset: stableReset,
      }));
    }
    return items;
  }, [hasResult, isFabricating, stableCopy, stableExportTxt, stableLoadSpecimen, stableReset, stableSave, t]);

  useRegisterContextualCommands(commands);
}

export interface VaultCommandsInput {
  readonly t: TFunction;
  readonly activeTab: VaultTab;
  readonly onSelectTab: (tab: VaultTab) => void;
  readonly onRefresh: () => void;
}

export function useVaultRouteCommands({
  t, activeTab, onSelectTab, onRefresh,
}: VaultCommandsInput): void {
  const stableSelectTab = useLatestCallback(onSelectTab);
  const stableRefresh = useLatestCallback(onRefresh);

  const commands = useMemo<ContextualCommand[]>(() => {
    const subtitle = t('nav.database');
    return [
      ...buildTabCommands({ specs: VAULT_TAB_SPECS, activeTab, subtitle, t, onSelect: stableSelectTab }),
      {
        id: 'ctx-vault-refresh',
        title: t('search.context.refreshVault'),
        subtitle,
        aliases: ['refresh', 'reload', 'aktualisieren', 'neu laden', 'vault', 'tresor'],
        icon: RefreshCw,
        order: 14,
        execute: stableRefresh,
      },
    ];
  }, [activeTab, stableRefresh, stableSelectTab, t]);

  useRegisterContextualCommands(commands);
}

export interface SettingsCommandsInput {
  readonly t: TFunction;
  readonly activeTab: string;
  readonly onSelectTab: (tab: SettingsTab) => void;
}

export function useSettingsRouteCommands({
  t, activeTab, onSelectTab,
}: SettingsCommandsInput): void {
  const stableSelectTab = useLatestCallback(onSelectTab);

  const commands = useMemo<ContextualCommand[]>(() => {
    const subtitle = t('nav.settings');
    return buildTabCommands({ specs: SETTINGS_TAB_SPECS, activeTab, subtitle, t, onSelect: stableSelectTab });
  }, [activeTab, stableSelectTab, t]);

  useRegisterContextualCommands(commands);
}
