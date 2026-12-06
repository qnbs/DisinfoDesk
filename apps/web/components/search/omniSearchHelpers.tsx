import React from 'react';
import { Clock, Compass, Database, FileText, Film, SlidersHorizontal, Terminal, User } from 'lucide-react';
import type { RetrievalHit } from '@/services/hybrid/localRetrieval';
import { normalizeCommandText, type PaletteCommand, type PaletteGroupId, type PaletteItemKind } from '@/utils/commandRegistry';

export interface PaletteDisplayItem {
  readonly id: string;
  readonly kind: PaletteItemKind;
  readonly title: string;
  readonly subtitle: string;
  readonly link?: string;
  readonly actionId?: PaletteCommand['actionId'];
  readonly icon: React.ReactNode;
  readonly isCurrent?: boolean;
  readonly isContextual?: boolean;
  readonly navigates?: boolean;
  readonly isRecent?: boolean;
}

const HIT_KIND_MAP: Readonly<Record<RetrievalHit['entityType'], PaletteItemKind>> = {
  theory: 'THEORY',
  author: 'AUTHOR',
  media: 'MEDIA',
  reference: 'REFERENCE',
};

const FOCUSABLE_SELECTOR = 'input:not([disabled]), button:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';

export function trapDialogFocus(container: HTMLElement, event: KeyboardEvent): void {
  if (event.key !== 'Tab') return;
  const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  if (items.length === 0) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const isInside = active instanceof HTMLElement && items.includes(active);
  const boundary = event.shiftKey ? first : last;
  if (!isInside || active === boundary) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

function encodeDomIdSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9-]/g, (char) => `_${char.codePointAt(0)?.toString(16) ?? '0'}_`);
}

export function optionDomId(item: PaletteDisplayItem): string {
  const scope = item.isRecent ? 'recent' : item.isContextual ? 'context' : item.kind.toLowerCase();
  return `omnisearch-option-${scope}-${encodeDomIdSegment(item.id)}`;
}

export function commandToDisplayItem(command: PaletteCommand, isRecent = false): PaletteDisplayItem {
  const Icon = command.icon;
  return {
    id: command.id,
    kind: command.kind,
    title: command.title,
    subtitle: command.subtitle,
    link: command.link,
    actionId: command.actionId,
    icon: command.emoji
      ? <span aria-hidden="true" className="text-sm leading-none">{command.emoji}</span>
      : <Icon size={15} aria-hidden="true" />,
    isCurrent: command.isCurrent,
    isContextual: command.isContextual,
    navigates: command.navigates,
    isRecent,
  };
}

function hitIcon(entityType: RetrievalHit['entityType']): React.ReactNode {
  if (entityType === 'author') return <User size={15} aria-hidden="true" />;
  if (entityType === 'media') return <Film size={15} aria-hidden="true" />;
  return <FileText size={15} aria-hidden="true" />;
}

export function retrievalHitToDisplayItem(hit: RetrievalHit): PaletteDisplayItem {
  const subtitle = hit.verificationStatus
    ? `${hit.subtitle} · ${hit.verificationStatus}`
    : hit.subtitle;
  return {
    id: hit.id,
    kind: HIT_KIND_MAP[hit.entityType],
    title: hit.title,
    subtitle,
    link: hit.link,
    icon: hitIcon(hit.entityType),
  };
}

export function groupIcon(group: PaletteGroupId): React.ReactNode {
  if (group === 'CONTEXT') return <SlidersHorizontal size={11} aria-hidden="true" />;
  if (group === 'RECENT') return <Clock size={11} aria-hidden="true" />;
  if (group === 'COMMANDS') return <Terminal size={11} aria-hidden="true" />;
  if (group === 'NAVIGATION') return <Compass size={11} aria-hidden="true" />;
  return <Database size={11} aria-hidden="true" />;
}

const GERMAN_CHAR_FOLDS: Readonly<Record<string, string>> = {
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  ß: 'ss',
};

function foldSingleChar(char: string): string {
  const lower = char.toLowerCase();
  if (lower in GERMAN_CHAR_FOLDS) return GERMAN_CHAR_FOLDS[lower];
  return lower.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
}

function buildNormalizedIndex(text: string): { normalized: string; starts: number[]; ends: number[] } {
  let normalized = '';
  const starts: number[] = [];
  const ends: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const folded = foldSingleChar(text[i]);
    for (let k = 0; k < folded.length; k += 1) {
      normalized += folded[k];
      starts.push(i);
      ends.push(i + 1);
    }
  }
  return { normalized, starts, ends };
}

function findMatchRange(text: string, rawQuery: string): { start: number; end: number } | null {
  const normalizedQuery = normalizeCommandText(rawQuery);
  if (normalizedQuery.length < 2) return null;
  const { normalized, starts, ends } = buildNormalizedIndex(text);
  const fullIdx = normalized.indexOf(normalizedQuery);
  if (fullIdx >= 0) {
    return { start: starts[fullIdx], end: ends[fullIdx + normalizedQuery.length - 1] };
  }
  for (const token of normalizedQuery.split(' ')) {
    if (token.length < 2) continue;
    const idx = normalized.indexOf(token);
    if (idx >= 0) return { start: starts[idx], end: ends[idx + token.length - 1] };
  }
  return null;
}

/** Safe React highlight without innerHTML; supports DE umlaut/eszett folding while rendering plain text nodes. */
export function renderHighlightedText(text: string, query: string): React.ReactNode {
  const range = findMatchRange(text, query);
  if (!range) return text;
  return (
    <>
      {text.slice(0, range.start)}
      <mark className="rounded-xs bg-accent-cyan/20 px-0.5 font-extrabold text-white ring-1 ring-accent-cyan/40">
        {text.slice(range.start, range.end)}
      </mark>
      {text.slice(range.end)}
    </>
  );
}
