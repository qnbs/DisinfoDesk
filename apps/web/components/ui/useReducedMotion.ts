import { useSyncExternalStore } from 'react';
import { useAppSelector } from '../../store/hooks';

const QUERY = '(prefers-reduced-motion: reduce)';
const media = (): MediaQueryList | null =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(QUERY) : null;
const subscribe = (onChange: () => void) => {
  const list = media();
  list?.addEventListener?.('change', onChange);
  return () => list?.removeEventListener?.('change', onChange);
};
const systemPrefersReduced = () => media()?.matches ?? false;

/**
 * True when the system or the app's own setting (Settings → Interface) asks for reduced motion. CSS follows both by
 * itself (styles.css); effects driven by JavaScript must ask this hook.
 */
export function useReducedMotion(): boolean {
  const app = useAppSelector((state) => state.settings.config.reducedMotion);
  const system = useSyncExternalStore(subscribe, systemPrefersReduced, () => false);
  return app || system;
}
