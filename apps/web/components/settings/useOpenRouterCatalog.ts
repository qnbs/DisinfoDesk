import { useCallback, useState } from 'react';
import { loadOpenRouterCatalog } from '../../services/aiProviderService';
import { isFresh, storedCatalog } from '../../services/openRouter/catalog';

type Status = 'idle' | 'loading' | 'failed';

/** The list of models: at once what is stored, however old, and a new one when it is needed. */
export function useOpenRouterCatalog() {
  const [catalog, setCatalog] = useState(storedCatalog);
  const [status, setStatus] = useState<Status>('idle');

  const reload = useCallback(async () => {
    setStatus('loading');
    try {
      setCatalog(await loadOpenRouterCatalog());
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  }, []);

  /** Nothing is requested before somebody wants to see the list. */
  const need = useCallback(() => {
    if (!catalog || !isFresh(catalog)) void reload();
  }, [catalog, reload]);

  return { catalog, status, reload, need };
}
