import { useEffect, useState, useSyncExternalStore } from 'react';
import type { BeforeInstallPromptEvent } from '../../types';

function subscribeToConnection(listener: () => void) {
  const events = ['online', 'offline'];
  for (const event of events) window.addEventListener(event, listener);
  return () => {
    for (const event of events) window.removeEventListener(event, listener);
  };
}

/** What the browser reports; it does not say whether a provider can be reached. */
export const useOnline = (): boolean => useSyncExternalStore(subscribeToConnection, () => navigator.onLine);

/** Asks the browser to install the app. Null while it does not offer that. */
export function useInstallPrompt(): (() => void) | null {
  const [offer, setOffer] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const keep = (event: Event) => {
      event.preventDefault();
      setOffer(event as BeforeInstallPromptEvent);
    };
    const forget = () => setOffer(null);
    window.addEventListener('beforeinstallprompt', keep);
    window.addEventListener('appinstalled', forget);
    return () => {
      window.removeEventListener('beforeinstallprompt', keep);
      window.removeEventListener('appinstalled', forget);
    };
  }, []);

  if (!offer) return null;
  return () => {
    void offer.prompt();
    setOffer(null);
  };
}

/** Ctrl+K, or Cmd+K on a Mac. */
const isSearchShortcut = ({ key, ctrlKey, metaKey }: KeyboardEvent): boolean => key === 'k' && [ctrlKey, metaKey].includes(true);

export function useSearchShortcut(open: () => void): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isSearchShortcut(event)) return;
      event.preventDefault();
      open();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);
}

/** A menu that Escape closes. */
export function useMenu(): { isOpen: boolean; toggle: () => void; close: () => void } {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = ({ key }: KeyboardEvent) => key === 'Escape' && setIsOpen(false);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);
  return { isOpen, toggle: () => setIsOpen((open) => !open), close: () => setIsOpen(false) };
}
