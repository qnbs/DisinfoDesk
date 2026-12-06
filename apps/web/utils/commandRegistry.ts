import type { TFunction } from 'i18next';
import {
  Download, Eye, Globe, Monitor, Moon, RefreshCw, Sparkles, Sun, Trash2, type LucideIcon,
} from 'lucide-react';
import { NAV_EMOJI, NAV_GROUPS } from '../components/layout/navigation';
import { RECENT_COMMANDS_KEY } from '../config/storageNames';
import type { AppearancePreference, Language } from '../types';
import { readItem, removeItem, writeItem } from './safeStorage';

export type PaletteItemKind = 'NAV' | 'ACTION' | 'THEORY' | 'AUTHOR' | 'MEDIA' | 'REFERENCE';

export type PaletteGroupId = 'CONTEXT' | 'RECENT' | 'COMMANDS' | 'NAVIGATION' | 'DATABASE';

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

export interface PaletteCommand {
  readonly id: string;
  readonly kind: 'NAV' | 'ACTION';
  readonly title: string;
  readonly subtitle: string;
  readonly aliases: readonly string[];
  readonly link?: string;
  readonly icon: LucideIcon;
  readonly emoji?: string;
  readonly isCurrent?: boolean;
  readonly isContextual?: boolean;
  readonly navigates?: boolean;
  readonly actionId?: SystemActionId;
  readonly order: number;
}

export interface CommandBuildContext {
  readonly t: TFunction;
  readonly language: Language;
  readonly pathname: string;
  readonly appearancePreference: AppearancePreference;
  readonly highContrast: boolean;
  readonly reducedMotion: boolean;
  readonly hasRecents: boolean;
}

interface RouteMatchInput {
  readonly pathname: string;
  readonly routePath: string;
}

interface FieldScoreInput {
  readonly normalizedField: string;
  readonly query: string;
  readonly tokens: readonly string[];
}

interface CommandScoreInput {
  readonly command: PaletteCommand;
  readonly normalizedQuery: string;
  readonly tokens: readonly string[];
}

interface RankCommandsInput {
  readonly commands: readonly PaletteCommand[];
  readonly rawQuery: string;
}

export interface RecordRecentInput {
  readonly commandId: string;
  readonly validIds: ReadonlySet<string>;
}

const MAX_RECENT_COMMANDS = 5;

const SYSTEM_COMMAND_IDS = [
  'act-lang',
  'act-theme-dark',
  'act-theme-light',
  'act-theme-system',
  'act-contrast',
  'act-motion',
  'act-export',
  'act-reload',
] as const;

export const KNOWN_COMMAND_IDS: ReadonlySet<string> = new Set([
  ...NAV_GROUPS.flatMap(({ pages }) => pages.map((page) => `nav-${page.id}`)),
  ...SYSTEM_COMMAND_IDS,
]);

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
  return isCommandModeQuery(trimmed) ? trimmed.slice(1).trim() : trimmed.trim();
}

function isRouteActive({ pathname, routePath }: RouteMatchInput): boolean {
  const clean = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (routePath === '/') return clean === '/' || clean === '';
  return clean === routePath || clean.startsWith(`${routePath}/`);
}

export function buildNavigationCommands(ctx: CommandBuildContext): PaletteCommand[] {
  const pages = NAV_GROUPS.flatMap(({ pages: groupPages }) => [...groupPages]);
  return pages.map((page, order) => ({
    id: `nav-${page.id}`,
    kind: 'NAV',
    title: ctx.t(`nav.${page.id}`),
    subtitle: ctx.t(`search.navSub.${page.id}`),
    aliases: [page.id, page.path.replace(/^\//, ''), ...(ROUTE_ALIASES[page.id] ?? [])],
    link: page.path,
    icon: page.Icon,
    emoji: NAV_EMOJI[page.id],
    isCurrent: isRouteActive({ pathname: ctx.pathname, routePath: page.path }),
    order,
  }));
}

function buildAppearanceActions(ctx: CommandBuildContext): PaletteCommand[] {
  const { t, appearancePreference, highContrast, reducedMotion } = ctx;
  return [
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
  ];
}

function buildUtilityActions(ctx: CommandBuildContext): PaletteCommand[] {
  const { t, language, hasRecents } = ctx;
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

export function buildSystemActionCommands(ctx: CommandBuildContext): PaletteCommand[] {
  return [...buildUtilityActions(ctx), ...buildAppearanceActions(ctx)].sort((a, b) => a.order - b.order);
}

function scoreField({ normalizedField, query, tokens }: FieldScoreInput): number {
  if (!normalizedField) return 0;
  if (normalizedField === query) return 100;
  if (normalizedField.startsWith(query)) return 80;
  const words = normalizedField.split(/[\s/\-_.:]+/);
  if (words.some((w) => w.startsWith(query))) return 65;
  if (normalizedField.includes(query)) return 45;
  return tokens.length > 1 && tokens.every((tok) => normalizedField.includes(tok)) ? 35 : 0;
}

function firstMismatchIndex(a: string, b: string): number {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    if (a[i] !== b[i]) return i;
  }
  return len;
}

function isOneEqualLengthEdit(a: string, b: string): boolean {
  const i = firstMismatchIndex(a, b);
  if (i === a.length) return true;
  if (a.slice(i + 1) === b.slice(i + 1)) return true;
  const isAdjacentSwap = a[i] === b[i + 1] && a[i + 1] === b[i];
  return isAdjacentSwap && a.slice(i + 2) === b.slice(i + 2);
}

function isOneDeletion(shorter: string, longer: string): boolean {
  const i = firstMismatchIndex(shorter, longer);
  return shorter.slice(i) === longer.slice(i + 1);
}

/** Bounded 1-edit Damerau-Levenshtein check (substitution, insertion, deletion, adjacent transposition). */
export function isWithinOneEdit(a: string, b: string): boolean {
  if (a.length === b.length) return isOneEqualLengthEdit(a, b);
  if (a.length + 1 === b.length) return isOneDeletion(a, b);
  if (b.length + 1 === a.length) return isOneDeletion(b, a);
  return false;
}

function collectCommandWords(command: PaletteCommand): string[] {
  const sources = [command.title, ...command.aliases];
  return sources.flatMap((text) => normalizeCommandText(text).split(/[\s/\-_.:]+/)).filter((word) => word.length >= 3);
}

function scoreTypoFallback(command: PaletteCommand, tokens: readonly string[]): number {
  if (tokens.length === 0 || tokens.some((tok) => tok.length < 4)) return 0;
  const words = collectCommandWords(command);
  const allMatch = tokens.every((tok) => words.some((word) => word.includes(tok) || isWithinOneEdit(tok, word)));
  return allMatch ? 22 : 0;
}

function scoreCommand({ command, normalizedQuery, tokens }: CommandScoreInput): number {
  const titleScore = scoreField({ normalizedField: normalizeCommandText(command.title), query: normalizedQuery, tokens }) * 3;
  const idScore = scoreField({ normalizedField: normalizeCommandText(command.id), query: normalizedQuery, tokens }) * 2;
  const subtitleScore = scoreField({ normalizedField: normalizeCommandText(command.subtitle), query: normalizedQuery, tokens }) * 1.5;
  const aliasScore = command.aliases.reduce(
    (best, alias) => Math.max(best, scoreField({ normalizedField: normalizeCommandText(alias), query: normalizedQuery, tokens }) * 2.2),
    0,
  );
  const combined = normalizeCommandText([command.title, command.subtitle, ...command.aliases].join(' '));
  const multiTokenFallback = tokens.length > 1 && tokens.every((tok) => combined.includes(tok)) ? 40 : 0;
  const primary = Math.max(titleScore, idScore, subtitleScore, aliasScore, multiTokenFallback);
  return primary > 0 ? primary : scoreTypoFallback(command, tokens);
}

/** Deterministic local ranking: exact > prefix > word prefix > alias > substring > multi-token; ties break by order then id. */
export function rankCommands({ commands, rawQuery }: RankCommandsInput): PaletteCommand[] {
  const normalizedQuery = normalizeCommandText(rawQuery);
  if (!normalizedQuery) return [...commands];
  const tokens = normalizedQuery.split(' ').filter(Boolean);

  return commands
    .map((command) => ({ command, score: scoreCommand({ command, normalizedQuery, tokens }) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => (b.score - a.score) || (a.command.order - b.command.order) || a.command.id.localeCompare(b.command.id))
    .map((entry) => entry.command);
}

function parseStoredIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : [];
  } catch {
    return [];
  }
}

function filterValidUniqueIds(ids: readonly string[], validIds: ReadonlySet<string>): string[] {
  const unique = new Set<string>();
  for (const id of ids) {
    if (validIds.has(id)) unique.add(id);
    if (unique.size >= MAX_RECENT_COMMANDS) break;
  }
  return Array.from(unique);
}

/** Read bounded list of validated command IDs (never arbitrary query text or private content). */
export function readRecentCommandIds(validIds: ReadonlySet<string> = KNOWN_COMMAND_IDS): string[] {
  return filterValidUniqueIds(parseStoredIds(readItem(RECENT_COMMANDS_KEY)), validIds);
}

export function recordRecentCommandId({ commandId, validIds }: RecordRecentInput): string[] {
  const current = readRecentCommandIds(validIds);
  if (!validIds.has(commandId) || commandId === 'act-clear-recents') return current;
  const next = [commandId, ...current.filter((id) => id !== commandId)].slice(0, MAX_RECENT_COMMANDS);
  writeItem(RECENT_COMMANDS_KEY, JSON.stringify(next));
  return next;
}

export function clearRecentCommandIds(): void {
  removeItem(RECENT_COMMANDS_KEY);
}
