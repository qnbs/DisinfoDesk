import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { PaletteCommand } from './commandRegistry';

export interface ContextualCommand {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly aliases: readonly string[];
  readonly icon: LucideIcon;
  readonly isCurrent?: boolean;
  readonly navigates?: boolean;
  readonly order: number;
  readonly execute: () => void;
}

const registrations = new Map<symbol, readonly ContextualCommand[]>();
const listeners = new Set<() => void>();
let cachedSnapshot: readonly ContextualCommand[] = [];

function rebuildSnapshot(): void {
  const seen = new Set<string>();
  const merged: ContextualCommand[] = [];
  for (const commands of registrations.values()) {
    for (const command of commands) {
      if (seen.has(command.id)) continue;
      seen.add(command.id);
      merged.push(command);
    }
  }
  merged.sort((a, b) => (a.order - b.order) || a.id.localeCompare(b.id));
  cachedSnapshot = merged;
}

function notifyListeners(): void {
  for (const listener of listeners) listener();
}

export function registerContextualCommands(
  source: symbol,
  commands: readonly ContextualCommand[],
): void {
  registrations.set(source, commands);
  rebuildSnapshot();
  notifyListeners();
}

export function unregisterContextualCommands(source: symbol): void {
  if (!registrations.delete(source)) return;
  rebuildSnapshot();
  notifyListeners();
}

export function subscribeContextualCommands(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getContextualCommandsSnapshot(): readonly ContextualCommand[] {
  return cachedSnapshot;
}

/**
 * Recheck live registration at execution time so unmounted routes or stale closures
 * never execute after a route transition (#474 §5).
 */
export function executeContextualCommand(commandId: string): boolean {
  const live = cachedSnapshot.find((command) => command.id === commandId);
  if (!live) return false;
  live.execute();
  return true;
}

export function toPaletteCommand(command: ContextualCommand): PaletteCommand {
  return {
    id: command.id,
    kind: 'ACTION',
    title: command.title,
    subtitle: command.subtitle,
    aliases: command.aliases,
    icon: command.icon,
    isCurrent: command.isCurrent,
    isContextual: true,
    navigates: command.navigates,
    order: command.order,
  };
}

/**
 * Register route-scoped commands synchronously in layout phase so detail route transitions
 * and unmounts never leave a paint window with stale handlers (#474 §5).
 */
export function useRegisterContextualCommands(commands: readonly ContextualCommand[]): void {
  const [source] = useState(() => Symbol('contextual-commands'));

  useLayoutEffect(() => {
    registerContextualCommands(source, commands);
  }, [source, commands]);

  useLayoutEffect(() => {
    return () => {
      unregisterContextualCommands(source);
    };
  }, [source]);
}

export function useContextualCommands(): readonly ContextualCommand[] {
  return useSyncExternalStore(
    subscribeContextualCommands,
    getContextualCommandsSnapshot,
    getContextualCommandsSnapshot,
  );
}

export function clearContextualCommandsForTest(): void {
  registrations.clear();
  cachedSnapshot = [];
  notifyListeners();
}
