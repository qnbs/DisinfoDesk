import { useCallback, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import {
  isVaultOverlayViewport,
  isVaultSplitScrollViewport,
  VAULT_OVERLAY_MEDIA_QUERY,
  VAULT_SPLIT_SCROLL_MEDIA_QUERY,
} from '../../utils/vaultRecords';

const INSPECTOR_SELECTOR = '[data-vault-inspector]';
const EDITOR_SELECTOR = '[data-vault-inspector-editor]';
const PANEL_SELECTOR = '[data-vault-inspector-panel]';

function activeInspectorControl(): string | null {
  const focused = document.activeElement;
  if (!focused?.closest(INSPECTOR_SELECTOR)) return null;
  return focused.matches(EDITOR_SELECTOR) ? EDITOR_SELECTOR : PANEL_SELECTOR;
}

export function useVaultInspectorViewport(): boolean {
  const restoreFocus = useRef<string | null>(null);

  const subscribe = useCallback((notify: () => void) => {
    if (typeof window.matchMedia !== 'function') return () => undefined;
    const media = window.matchMedia(VAULT_OVERLAY_MEDIA_QUERY);
    const onChange = () => {
      restoreFocus.current = activeInspectorControl();
      notify();
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  const overlay = useSyncExternalStore(subscribe, isVaultOverlayViewport, () => false);

  useLayoutEffect(() => {
    const selector = restoreFocus.current;
    restoreFocus.current = null;
    if (selector) document.querySelector<HTMLElement>(selector)?.focus();
  }, [overlay]);

  return overlay;
}

export function useVaultSplitScrollViewport(): boolean {
  const subscribe = useCallback((notify: () => void) => {
    if (typeof window.matchMedia !== 'function') return () => undefined;
    const media = window.matchMedia(VAULT_SPLIT_SCROLL_MEDIA_QUERY);
    media.addEventListener('change', notify);
    return () => media.removeEventListener('change', notify);
  }, []);
  return useSyncExternalStore(subscribe, isVaultSplitScrollViewport, () => false);
}
