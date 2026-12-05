import { type RefObject, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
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
      if (event.target instanceof Element && event.target.closest('dialog[open]')) return;
      open();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);
}

const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';

function subscribeToDesktopMedia(listener: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const media = window.matchMedia(DESKTOP_MEDIA_QUERY);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

const isDesktopViewport = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DESKTOP_MEDIA_QUERY).matches
    : false;

interface Menu {
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
  /** Closes the sheet and restores focus to the invoking Menu button. */
  dismiss: () => void;
  /** The button that opens it. */
  button: RefObject<HTMLButtonElement | null>;
}

/**
 * A mobile sheet menu closed by Escape, route changes, or crossing into the desktop breakpoint.
 * After Escape or explicit dismissal, focus returns to the invoking Menu button.
 */
export function useMenu(pathname: string): Menu {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);
  const isDesktop = useSyncExternalStore(subscribeToDesktopMedia, isDesktopViewport, () => false);

  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    if (open) setOpen(false);
  }
  if (isDesktop && open) {
    setOpen(false);
  }

  const isOpen = open && !isDesktop;
  const close = useCallback(() => setOpen(false), []);
  const dismiss = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key !== 'Escape') return;
      dismiss();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, dismiss]);

  return { isOpen, toggle: () => setOpen((current) => !current), close, dismiss, button };
}
