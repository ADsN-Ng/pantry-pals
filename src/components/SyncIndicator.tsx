import { useStoreContext } from '../context/StoreContext';
import { useSyncStatus } from '../hooks/useSyncStatus';
import { Icon } from './Icon';

export function SyncIndicator() {
  const { store } = useStoreContext();
  const { online, pending, syncing } = useSyncStatus(store);

  if (online && !syncing && pending === 0) return null;

  const label = !online
    ? pending > 0
      ? `Offline · ${pending} to sync`
      : 'Offline'
    : syncing
      ? 'Syncing…'
      : `${pending} to sync`;

  const description = !online
    ? store.mode === 'demo'
      ? 'You are offline. Demo data is saved on this device.'
      : 'You are offline. Changes are saved on this device and will sync when you reconnect.'
    : label;

  return (
    <span
      role="status"
      aria-live="polite"
      title={description}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold ${
        online ? 'bg-brand-soft text-brand-ink' : 'bg-warn/15 text-warn'
      }`}
    >
      <Icon
        name={online ? 'cloud' : 'cloudOff'}
        className={`h-4 w-4 ${syncing ? 'animate-pulse' : ''}`}
      />
      {label}
      <span className="sr-only">. {description}</span>
    </span>
  );
}
