import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** "Set up key" elsewhere in the app leads straight to the field of that provider. */
export function useKeyFieldFocus(): void {
  const { keyFor } = (useLocation().state ?? {}) as { keyFor?: string };

  useEffect(() => {
    const field = keyFor ? document.getElementById(`${keyFor}-api-key`) : null;
    field?.scrollIntoView({ block: 'center' });
    field?.focus({ preventScroll: true });
  }, [keyFor]);
}
