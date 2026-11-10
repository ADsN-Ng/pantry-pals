import { useEffect, useState } from 'react';
import type { GroceryStore, SyncStatus } from '../data';

function browserOnline(): boolean {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

/** Online state plus pending offline changes, when the store tracks them. */
export function useSyncStatus(store: GroceryStore): SyncStatus {
  const [status, setStatus] = useState<SyncStatus>(
    () =>
      store.sync?.getStatus() ?? {
        online: browserOnline(),
        pending: 0,
        syncing: false,
        lastError: null,
      },
  );

  useEffect(() => {
    if (store.sync) {
      setStatus(store.sync.getStatus());
      return store.sync.onStatusChange(setStatus);
    }
    const update = () => setStatus((s) => ({ ...s, online: browserOnline() }));
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, [store]);

  return status;
}
