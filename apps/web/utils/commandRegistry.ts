import type { TFunction } from 'i18next';
import {
  Download, Eye, Globe, Monitor, Moon, RefreshCw, Sparkles, Sun, Trash2, type LucideIcon,
} from 'lucide-react';
import { NAV_EMOJI, NAV_GROUPS } from '../components/layout/navigation';
import { RECENT_COMMANDS_KEY } from '../config/storageNames';
import type { AppearancePreference, Language } from '../types';
import { readItem, removeItem, writeItem } from './safeStorage';

export type PaletteItemKind = 'NAV' | 'ACTION' | 'THEORY' | 'AUTHOR' | 'MEDIA' | 'REFERENCE';

export type PaletteGroupId = 'RECENT' | 'COMMANDS' | 'NAVIGATION' | 'DATABASE';

export interface PaletteCommand {
  readonly id: string;
  readonly kind: 'NAV' | 'ACTION';
  readonly title: string;
  readonly subtitle: string;
  readonly aliases: readonly string[];
  readonly link?: string;
  readonly icon: LucideIcon;
  readonly emoji?: string;
  readonly shortcutHint?: string;
  readonly isCurrent?: boolean;
  readonly actionId?: SystemActionId;
  readonly order: number;
}

export type SystemActionId =
  | 'toggle-language'
  | 'theme-dark'
  | 'theme-light'
  | 'theme-system'
  | 'toggle-contrast'
  | 'toggle-motion'
  | 'export-vault'
  | 'reload-app'
  | 'clear-recents';

export interface CommandBuildContext {
  readonly t: TFunction;
  readonly language: Language;
  readonly pathname: string;
  readonly appearancePreference: AppearancePreference;
  readonly highContrast: boolean;
  readonly reducedMotion: boolean;
  readonly hasRecents: boolean;
}

const MAX_RECENT_COMMANDS = 5;

/** Bilingual aliases for canonical routes so both DE and EN queries resolve reliably (#474). */
export const ROUTE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  dashboard: ['home', 'overview', 'situation report', 'lagebericht', 'globe', 'globus', 'start'],
  archive: ['theories', 'theorien', 'catalog', 'katalog', 'narratives', 'narrative', 'database'],
  dangerous: ['threats', 'bedrohungen', 'omega', 'matrix', 'risk', 'gefahr', 'extrem'],
  authors: ['author library', 'autoren', 'personen', 'figures', 'researchers', 'feather'],
  media: ['media', 'medien', 'culture', 'kultur', 'film', 'books', 'bücher', 'movies'],
  factcheck: ['fact check', 'factcheck', 'faktencheck', 'claim', 'behauptung', 'verify', 'prüfen'],
  chat: ['debunk', 'debunk-bot', 'dr. veritas', 'veritas', 'assistant', 'ki', 'ai', 'dialog'],
  analyses: ['saved analyses', 'gespeicherte analysen', 'reports', 'berichte', 'dossiers'],
  virality: ['virality', 'viralität', 'simulation', 'network', 'netzwerk', 'sir', 'r-value'],
  generator: ['satire', 'fabricator', 'printer bay', 'reality engine', 'skull', 'fiktion', 'parody'],
  editor: ['theory lab', 'theorie-labor', 'create', 'erstellen', 'draft', 'entwurf', 'new theory'],
  database: ['vault', 'tresor', 'indexeddb', 'storage', 'speicher', 'records', 'backup'],
  settings: ['settings', 'einstellungen', 'config', 'api key', 'provider', 'theme', 'appearance'],
  help: ['help', 'hilfe', 'guide', 'handbuch', 'glossary', 'faq', 'shortcuts', 'tastenkürzel'],
  privacy: ['privacy', 'datenschutz', 'gdpr', 'dsgvo', 'consent', 'einwilligung', 'legal'],
};

/** Fold case, diacritics, and German umlauts/eszett for deterministic DE/EN matching. */
export function normalizeCommandText(value: string): string {
  return value
    .toLowerCase()
    .replaceAll('ä', 'ae')
    .replaceAll('ö', 'oe')
    .replaceAll('ü', 'ue')
    .replaceAll('ß', 'ss')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isCommandModeQuery(rawQuery: string): boolean {
  const trimmed = rawQuery.trimStart();
  return trimmed.startsWith('/') || trimmed.startsWith('>');
}

export function stripCommandPrefix(rawQuery: string): string {
  const trimmed = rawQuery.trimStart();
  if (trimmed.startsWith('/') || trimmed.startsWith('>')) {
    return trimmed.slice(1).trim();
  }
  return trimmed.trim();
}

function isRouteActive(pathname: string, routePath: string): boolean {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (routePath === '/') return clean === '/' || clean === '';
  return clean === routePath || clean.startsWith(`${routePath}/`);
}

export function buildNavigationCommands(ctx: CommandBuildContext): PaletteCommand[] {
  const items: PaletteCommand[] = [];
  let order = 0;
  for (const group of NAV_GROUPS) {
    for (const page of group.pages) {
      items.push({
        id: `nav-${page.id}`,
        kind: 'NAV',
        title: ctx.t(`nav.${page.id}`),
        subtitle: ctx.t(`search.navSub.${page.id}`),
        aliases: [page.id, page.path.replace(/^\//, ''), ...(ROUTE_ALIASES[page.id] ?? [])],
        link: page.path,
        icon: page.Icon,
        emoji: NAV_EMOJI[page.id],
        isCurrent: isRouteActive(ctx.pathname, page.path),
        order: order++,
      });
    }
  }
  return items;
}

export function buildSystemActionCommands(ctx: CommandBuildContext): PaletteCommand[] {
  const { t, language, appearancePreference, highContrast, reducedMotion, hasRecents } = ctx;
  const actions: PaletteCommand[] = [
    {
      id: 'act-lang',
      kind: 'ACTION',
      actionId: 'toggle-language',
      title: language === 'de' ? t('search.switchLanguageEn') : t('search.switchLanguageDe'),
      subtitle: t('search.localization'),
      aliases: ['language', 'sprache', 'english', 'deutsch', 'en', 'de', 'locale', 'i18n'],
      icon: Globe,
      order: 100,
    },
    {
      id: 'act-theme-dark',
      kind: 'ACTION',
      actionId: 'theme-dark',
      title: t('search.actions.themeDark'),
      subtitle: t('search.actions.appearanceMode'),
      aliases: ['dark', 'dunkel', 'night', 'nacht', 'theme', 'design', 'appearance', 'darstellung'],
      icon: Moon,
      isCurrent: appearancePreference === 'dark',
      order: 101,
    },
    {
      id: 'act-theme-light',
      kind: 'ACTION',
      actionId: 'theme-light',
      title: t('search.actions.themeLight'),
      subtitle: t('search.actions.appearanceMode'),
      aliases: ['light', 'hell', 'day', 'tag', 'theme', 'design', 'appearance', 'darstellung'],
      icon: Sun,
      isCurrent: appearancePreference === 'light',
      order: 102,
    },
    {
      id: 'act-theme-system',
      kind: 'ACTION',
      actionId: 'theme-system',
      title: t('search.actions.themeSystem'),
      subtitle: t('search.actions.appearanceMode'),
      aliases: ['system', 'auto', 'os', 'theme', 'appearance', 'darstellung'],
      icon: Monitor,
      isCurrent: appearancePreference === 'system',
      order: 103,
    },
    {
      id: 'act-contrast',
      kind: 'ACTION',
      actionId: 'toggle-contrast',
      title: highContrast ? t('search.actions.disableHighContrast') : t('search.actions.enableHighContrast'),
      subtitle: t('search.actions.visualMode'),
      aliases: ['contrast', 'kontrast', 'accessibility', 'barrierefreiheit', 'a11y'],
      icon: Eye,
      isCurrent: highContrast,
      order: 104,
    },
    {
      id: 'act-motion',
      kind: 'ACTION',
      actionId: 'toggle-motion',
      title: reducedMotion ? t('search.actions.enableMotion') : t('search.actions.reduceMotion'),
      subtitle: t('search.actions.motionMode'),
      aliases: ['motion', 'animation', 'bewegung', 'reduzierte bewegung', 'reduced motion', 'a11y'],
      icon: Sparkles,
      isCurrent: reducedMotion,
      order: 105,
    },
    {
      id: 'act-export',
      kind: 'ACTION',
      actionId: 'export-vault',
      title: t('search.actions.dataDump'),
      subtitle: t('search.actions.exportVault'),
      aliases: ['export', 'backup', 'download', 'json', 'vault', 'tresor', 'sicherung'],
      icon: Download,
      order: 106,
    },
    {
      id: 'act-reload',
      kind: 'ACTION',
      actionId: 'reload-app',
      title: t('search.actions.systemReboot'),
      subtitle: t('search.actions.reloadPage'),
      aliases: ['reload', 'refresh', 'neu laden', 'neustart', 'reboot'],
      icon: RefreshCw,
      order: 107,
    },
  ];

  if (hasRecents) {
    actions.push({
      id: 'act-clear-recents',
      kind: 'ACTION',
      actionId: 'clear-recents',
      title: t('search.actions.clearRecents'),
      subtitle: t('search.actions.recentCommands'),
      aliases: ['clear', 'recent', 'verlauf', 'zuletzt', 'reset', 'leeren'],
      icon: Trash2,
      order: 108,
    });
  }

  return actions;
}

function scoreField(normalizedField: string, query: string, tokens: readonly string[]): number {
  if (!normalizedField) return 0;
  if (normalizedField === query) return 100;
  if (normalizedField.startsWith(query)) return 80;
  const words = normalizedField.split(/[\s/\-_.:]+/);
  if (words.some((w) => w.startsWith(query))) return 65;
  if (normalizedField.includes(query)) return 45;
  if (tokens.length > 1 && tokens.every((tok) => normalizedField.includes(tok))) return 35;
  return 0;
}

function scoreCommand(command: PaletteCommand, normalizedQuery: string, tokens: readonly string[]): number {
  const titleScore = scoreField(normalizeCommandText(command.title), normalizedQuery, tokens) * 3;
  const idScore = scoreField(normalizeCommandText(command.id), normalizedQuery, tokens) * 2;
  const subtitleScore = scoreField(normalizeCommandText(command.subtitle), normalizedQuery, tokens) * 1.5;
  let aliasScore = 0;
  for (const alias of command.aliases) {
    aliasScore = Math.max(aliasScore, scoreField(normalizeCommandText(alias), normalizedQuery, tokens) * 2.2);
  }
  const combined = normalizeCommandText([command.title, command.subtitle, ...command.aliases].join(' '));
  const multiTokenFallback = tokens.length > 1 && tokens.every((tok) => combined.includes(tok)) ? 40 : 0;
  return Math.max(titleScore, idScore, subtitleScore, aliasScore, multiTokenFallback);
}

/** Deterministic local ranking: exact > prefix > word prefix > alias > substring > multi-token; ties break by order then id. */
export function rankCommands(commands: readonly PaletteCommand[], rawQuery: string): PaletteCommand[] {
  const normalizedQuery = normalizeCommandText(rawQuery);
  if (!normalizedQuery) return [...commands];
  const tokens = normalizedQuery.split(' ').filter(Boolean);

  return commands
    .map((command) => ({ command, score: scoreCommand(command, normalizedQuery, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => (b.score - a.score) || (a.command.order - b.command.order) || a.command.id.localeCompare(b.command.id))
    .map((entry) => entry.command);
}

/** Read bounded list of recent command IDs (never query text or private content). */
export function readRecentCommandIds(validIds?: ReadonlySet<string>): string[] {
  const raw = readItem(RECENT_COMMANDS_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const entry of parsed) {
      if (typeof entry !== 'string' || !entry || seen.has(entry)) continue;
      if (validIds && !validIds.has(entry)) continue;
      seen.add(entry);
      ids.push(entry);
      if (ids.length >= MAX_RECENT_COMMANDS) break;
    }
    return ids;
  } catch {
    return [];
  }
}

export function recordRecentCommandId(commandId: string, validIds?: ReadonlySet<string>): string[] {
  if (!commandId || commandId === 'act-clear-recents') return readRecentCommandIds(validIds);
  if (validIds && !validIds.has(commandId)) return readRecentCommandIds(validIds);
  const next = [commandId, ...readRecentCommandIds(validIds).filter((id) => id !== commandId)].slice(0, MAX_RECENT_COMMANDS);
  writeItem(RECENT_COMMANDS_KEY, JSON.stringify(next));
  return next;
}

export function clearRecentCommandIds(): void {
  removeItem(RECENT_COMMANDS_KEY);
}
