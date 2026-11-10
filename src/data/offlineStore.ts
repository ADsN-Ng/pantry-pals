import type { GroceryItem, ListChangeEvent, UserProfile } from '../types/models';
import { createId, nowIso } from '../lib/id';
import type { CreateItemInput, GroceryStore, SyncStatus, UpdateItemInput } from './store';

/**
 * Wraps a networked store so item edits keep working offline.
 *
 * - Reads are cached in storage and served from the cache when offline.
 * - Item writes made offline (or that fail with a network error) go into a
 *   persisted queue and show up straight away through an optimistic overlay.
 * - The queue flushes in order when the browser comes back online. Items
 *   created offline get a temporary id that is swapped for the real one.
 */

type QueuedOp =
  | {
      kind: 'add';
      opId: string;
      listId: string;
      tempId: string;
      input: CreateItemInput;
      at: string;
    }
  | { kind: 'update'; opId: string; listId: string; itemId: string; input: UpdateItemInput }
  | { kind: 'delete'; opId: string; listId: string; itemId: string };

type Persisted = {
  queue: QueuedOp[];
  cache: Record<string, unknown>;
};

export type OfflineStoreOptions = {
  storage?: Storage;
  storageKey?: string;
  isOnline?: () => boolean;
  /** Where `online` and `offline` events come from. Defaults to window. */
  events?: EventTarget;
  retryMs?: number;
};

const TEMP_PREFIX = 'tmp_';

export function isTempId(id: string): boolean {
  return id.startsWith(TEMP_PREFIX);
}

export function isNetworkError(err: unknown): boolean {
  if (err instanceof TypeError) return true;
  const message =
    err && typeof err === 'object' && 'message' in err ? String(err.message) : String(err);
  return /failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(
    message,
  );
}

function sortItems(items: GroceryItem[]): GroceryItem[] {
  return [...items].sort((a, b) => {
    if (a.checked !== b.checked) return a.checked ? 1 : -1;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

function applyPatch(item: GroceryItem, input: UpdateItemInput, user: UserProfile | null) {
  const next: GroceryItem = { ...item, updatedAt: nowIso() };
  if (input.name !== undefined) next.name = input.name.trim() || item.name;
  if (input.quantity !== undefined) next.quantity = input.quantity.trim() || '1';
  if (input.note !== undefined) next.note = input.note.trim();
  if (input.category !== undefined) next.category = input.category;
  if (input.checked !== undefined) {
    next.checked = input.checked;
    next.checkedBy = input.checked ? (user?.id ?? null) : null;
    next.checkedByName = input.checked ? (user?.displayName ?? 'You') : null;
  }
  return next;
}

export function createOfflineStore(
  inner: GroceryStore,
  options: OfflineStoreOptions = {},
): GroceryStore {
  const storage = options.storage ?? localStorage;
  const storageKey = options.storageKey ?? 'pantry-pals.offline.v1';
  const isOnline =
    options.isOnline ?? (() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const events = options.events ?? (typeof window !== 'undefined' ? window : undefined);
  const retryMs = options.retryMs ?? 15_000;

  const load = (): Persisted => {
    try {
      const raw = storage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Persisted>;
        return { queue: parsed.queue ?? [], cache: parsed.cache ?? {} };
      }
    } catch {
      // Corrupt storage: start fresh rather than break the app.
    }
    return { queue: [], cache: {} };
  };

  let state = load();
  const save = () => storage.setItem(storageKey, JSON.stringify(state));

  let status: SyncStatus = {
    online: isOnline(),
    pending: state.queue.length,
    syncing: false,
    lastError: null,
  };
  const statusListeners = new Set<(s: SyncStatus) => void>();
  const changeListeners = new Set<(e: ListChangeEvent) => void>();
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let flushing: Promise<void> | null = null;

  const setStatus = (patch: Partial<SyncStatus>) => {
    status = { ...status, ...patch, pending: state.queue.length };
    for (const l of statusListeners) l(status);
  };

  const emit = (event: ListChangeEvent) => {
    for (const l of changeListeners) l(event);
  };

  const scheduleRetry = () => {
    if (retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void flush();
    }, retryMs);
  };

  const goOffline = () => {
    setStatus({ online: false });
    scheduleRetry();
  };

  const cachedUser = () => (state.cache.user as UserProfile | null | undefined) ?? null;

  async function read<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    if (status.online) {
      try {
        const value = await fetcher();
        state.cache[key] = value;
        save();
        return value;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        goOffline();
      }
    }
    if (key in state.cache) return state.cache[key] as T;
    throw new Error("You're offline and this hasn't been loaded on this device yet.");
  }

  const enqueue = (op: QueuedOp) => {
    state.queue.push(op);
    save();
    setStatus({});
    emit({ type: 'items', listId: op.listId });
    if (status.online) void flush();
  };

  /** Run the write now if we can, otherwise queue it. */
  async function writeOrQueue<T>(op: QueuedOp, run: () => Promise<T>, optimistic: () => T) {
    if (status.online && state.queue.length === 0) {
      try {
        return await run();
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        goOffline();
      }
    }
    enqueue(op);
    return optimistic();
  }

  const cachedItems = (listId: string) =>
    (state.cache[`items:${listId}`] as GroceryItem[] | undefined) ?? [];

  const findCachedItem = (itemId: string): GroceryItem | undefined => {
    for (const [key, value] of Object.entries(state.cache)) {
      if (!key.startsWith('items:')) continue;
      const hit = (value as GroceryItem[]).find((i) => i.id === itemId);
      if (hit) return hit;
    }
    return undefined;
  };

  const tempItem = (op: Extract<QueuedOp, { kind: 'add' }>): GroceryItem => {
    const user = cachedUser();
    const base: GroceryItem = {
      id: op.tempId,
      listId: op.listId,
      name: op.input.name.trim(),
      quantity: (op.input.quantity ?? '').trim() || '1',
      note: (op.input.note ?? '').trim(),
      category: op.input.category ?? 'Other',
      checked: false,
      addedBy: user?.id ?? '',
      addedByName: user?.displayName ?? 'You',
      checkedBy: null,
      checkedByName: null,
      createdAt: op.at,
      updatedAt: op.at,
    };
    return op.input.checked ? applyPatch(base, { checked: true }, user) : base;
  };

  /** Cached server items with the pending queue applied on top. */
  const overlay = (listId: string, items: GroceryItem[]): GroceryItem[] => {
    let next = [...items];
    const user = cachedUser();
    for (const op of state.queue) {
      if (op.listId !== listId) continue;
      if (op.kind === 'add') next.push(tempItem(op));
      if (op.kind === 'update') {
        next = next.map((i) => (i.id === op.itemId ? applyPatch(i, op.input, user) : i));
      }
      if (op.kind === 'delete') next = next.filter((i) => i.id !== op.itemId);
    }
    return sortItems(next);
  };

  async function flush(): Promise<void> {
    if (flushing) return flushing;
    if (state.queue.length === 0) {
      setStatus({ online: isOnline() || status.online });
      return;
    }
    flushing = (async () => {
      setStatus({ syncing: true });
      const touched = new Set<string>();
      while (state.queue.length > 0) {
        const op = state.queue[0]!;
        try {
          if (op.kind === 'add') {
            const created = await inner.addItem(op.listId, op.input);
            // Point later queued edits at the real id.
            for (const later of state.queue) {
              if (later.kind !== 'add' && later.itemId === op.tempId) later.itemId = created.id;
            }
          } else if (op.kind === 'update') {
            await inner.updateItem(op.itemId, op.input);
          } else {
            await inner.deleteItem(op.itemId);
          }
        } catch (err) {
          if (isNetworkError(err)) {
            setStatus({ online: false, syncing: false });
            scheduleRetry();
            return;
          }
          // The server rejected it (for example you lost access). Drop it so
          // one bad change can't block the rest.
          setStatus({ lastError: err instanceof Error ? err.message : 'A change could not sync' });
        }
        state.queue.shift();
        save();
        touched.add(op.listId);
        setStatus({ online: true });
      }
      setStatus({ syncing: false, online: true });
      for (const listId of touched) emit({ type: 'items', listId });
      emit({ type: 'lists' });
    })().finally(() => {
      flushing = null;
    });
    return flushing;
  }

  events?.addEventListener('online', () => {
    setStatus({ online: true });
    void flush();
  });
  events?.addEventListener('offline', () => setStatus({ online: false }));
  if (status.online && state.queue.length > 0) void flush();

  return {
    ...inner,
    mode: inner.mode,

    sync: {
      getStatus: () => status,
      onStatusChange(callback) {
        statusListeners.add(callback);
        return () => statusListeners.delete(callback);
      },
      flush,
    },

    async getCurrentUser() {
      const user = await inner.getCurrentUser();
      state.cache.user = user;
      save();
      return user;
    },

    async signOut() {
      await inner.signOut();
      // Don't leave someone's lists on a shared device.
      state = { queue: [], cache: {} };
      save();
      setStatus({});
    },

    onAuthChange(callback) {
      return inner.onAuthChange((user) => {
        state.cache.user = user;
        save();
        callback(user);
      });
    },

    listLists: () => read('lists', () => inner.listLists()),
    listActivity: (listId, limit) =>
      read(`activity:${listId}`, () => inner.listActivity(listId, limit)),
    getList: (listId) => read(`list:${listId}`, () => inner.getList(listId)),
    listMembers: (listId) => read(`members:${listId}`, () => inner.listMembers(listId)),

    async listItems(listId) {
      const items = await read(`items:${listId}`, () => inner.listItems(listId));
      return overlay(listId, items);
    },

    addItem(listId, input) {
      const name = input.name.trim();
      if (!name) return Promise.reject(new Error('Item name is required'));
      const op: QueuedOp = {
        kind: 'add',
        opId: createId('op'),
        listId,
        tempId: createId(TEMP_PREFIX.slice(0, -1)),
        input: { ...input, name },
        at: nowIso(),
      };
      return writeOrQueue(
        op,
        () => inner.addItem(listId, input),
        () => tempItem(op),
      );
    },

    async updateItem(itemId, input) {
      if (isTempId(itemId)) {
        const add = state.queue.find(
          (op): op is Extract<QueuedOp, { kind: 'add' }> =>
            op.kind === 'add' && op.tempId === itemId,
        );
        if (!add) throw new Error('Item not found');
        add.input = { ...add.input, ...input };
        save();
        emit({ type: 'items', listId: add.listId });
        return tempItem(add);
      }
      const existing = findCachedItem(itemId);
      const listId = existing?.listId ?? '';
      const op: QueuedOp = { kind: 'update', opId: createId('op'), listId, itemId, input };
      return writeOrQueue(
        op,
        () => inner.updateItem(itemId, input),
        () => {
          if (!existing) throw new Error("You're offline and this item isn't cached yet.");
          return overlay(listId, cachedItems(listId)).find((i) => i.id === itemId) ?? existing;
        },
      );
    },

    async deleteItem(itemId) {
      if (isTempId(itemId)) {
        const add = state.queue.find((op) => op.kind === 'add' && op.tempId === itemId);
        state.queue = state.queue.filter(
          (op) => !(op.kind === 'add' ? op.tempId === itemId : op.itemId === itemId),
        );
        save();
        setStatus({});
        if (add) emit({ type: 'items', listId: add.listId });
        return;
      }
      const listId = findCachedItem(itemId)?.listId ?? '';
      const op: QueuedOp = { kind: 'delete', opId: createId('op'), listId, itemId };
      await writeOrQueue(
        op,
        () => inner.deleteItem(itemId),
        () => undefined,
      );
    },

    subscribe(callback) {
      changeListeners.add(callback);
      const unsubscribe = inner.subscribe(callback);
      return () => {
        changeListeners.delete(callback);
        unsubscribe();
      };
    },
  };
}
