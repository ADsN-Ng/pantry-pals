import { beforeEach, describe, expect, it } from 'vitest';
import { createDemoStore } from '../data/demoStore';
import { createOfflineStore, isNetworkError, isTempId } from '../data/offlineStore';
import type { GroceryStore } from '../data/store';

/** A demo store that throws fetch-style errors while `down` is true. */
function flaky(inner: GroceryStore) {
  const net = { down: false };
  const guard =
    <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    (...args: A): Promise<R> =>
      net.down ? Promise.reject(new TypeError('Failed to fetch')) : fn(...args);
  const store: GroceryStore = {
    ...inner,
    listLists: guard(inner.listLists),
    getList: guard(inner.getList),
    listMembers: guard(inner.listMembers),
    listItems: guard(inner.listItems),
    addItem: guard(inner.addItem),
    updateItem: guard(inner.updateItem),
    deleteItem: guard(inner.deleteItem),
  };
  return { store, net };
}

function setup() {
  const server = createDemoStore();
  const { store: network, net } = flaky(server);
  const events = new EventTarget();
  const browser = { online: true };
  const make = () =>
    createOfflineStore(network, {
      storageKey: 'test.offline',
      isOnline: () => browser.online,
      events,
      retryMs: 60_000,
    });
  const goOffline = () => {
    browser.online = false;
    net.down = true;
    events.dispatchEvent(new Event('offline'));
  };
  const goOnline = async (store: GroceryStore) => {
    browser.online = true;
    net.down = false;
    events.dispatchEvent(new Event('online'));
    await store.sync!.flush();
  };
  return { server, make, goOffline, goOnline, net };
}

describe('offline store', () => {
  beforeEach(() => localStorage.clear());

  it('writes straight through while online', async () => {
    const { server, make } = setup();
    const store = make();
    const [list] = await store.listLists();
    const created = await store.addItem(list!.id, { name: 'Eggs', category: 'Dairy' });
    expect(isTempId(created.id)).toBe(false);
    expect(store.sync!.getStatus().pending).toBe(0);
    expect((await server.listItems(list!.id)).map((i) => i.name)).toContain('Eggs');
  });

  it('queues items added and ticked offline, then syncs them on reconnect', async () => {
    const { server, make, goOffline, goOnline } = setup();
    const store = make();
    const [list] = await store.listLists();
    await store.listItems(list!.id); // warm the cache

    goOffline();
    const temp = await store.addItem(list!.id, { name: 'Bread', category: 'Bakery' });
    expect(isTempId(temp.id)).toBe(true);
    await store.updateItem(temp.id, { checked: true });

    const offlineView = await store.listItems(list!.id);
    expect(offlineView.find((i) => i.name === 'Bread')?.checked).toBe(true);
    expect(store.sync!.getStatus()).toMatchObject({ online: false, pending: 1 });
    expect((await server.listItems(list!.id)).map((i) => i.name)).not.toContain('Bread');

    await goOnline(store);
    const synced = (await server.listItems(list!.id)).find((i) => i.name === 'Bread');
    expect(synced?.checked).toBe(true);
    expect(store.sync!.getStatus()).toMatchObject({ online: true, pending: 0 });
  });

  it('applies offline ticks and removals to existing items', async () => {
    const { server, make, goOffline, goOnline } = setup();
    const store = make();
    const [list] = await store.listLists();
    const items = await store.listItems(list!.id);
    const bananas = items.find((i) => i.name === 'Bananas')!;
    const milk = items.find((i) => i.name === 'Oat milk')!;

    goOffline();
    await store.updateItem(bananas.id, { checked: true });
    await store.deleteItem(milk.id);
    const view = await store.listItems(list!.id);
    expect(view.find((i) => i.id === bananas.id)?.checked).toBe(true);
    expect(view.some((i) => i.id === milk.id)).toBe(false);
    expect(store.sync!.getStatus().pending).toBe(2);

    await goOnline(store);
    const after = await server.listItems(list!.id);
    expect(after.find((i) => i.id === bananas.id)?.checked).toBe(true);
    expect(after.some((i) => i.id === milk.id)).toBe(false);
  });

  it('drops an item added and removed while offline without syncing anything', async () => {
    const { make, goOffline } = setup();
    const store = make();
    const [list] = await store.listLists();
    await store.listItems(list!.id);
    goOffline();
    const temp = await store.addItem(list!.id, { name: 'Chips' });
    await store.deleteItem(temp.id);
    expect(store.sync!.getStatus().pending).toBe(0);
  });

  it('keeps the queue across reloads', async () => {
    const { server, make, goOffline, goOnline } = setup();
    const first = make();
    const [list] = await first.listLists();
    await first.listItems(list!.id);
    goOffline();
    await first.addItem(list!.id, { name: 'Coffee' });

    const reloaded = make();
    expect(reloaded.sync!.getStatus().pending).toBe(1);
    expect((await reloaded.listItems(list!.id)).map((i) => i.name)).toContain('Coffee');
    await goOnline(reloaded);
    expect((await server.listItems(list!.id)).map((i) => i.name)).toContain('Coffee');
  });

  it('queues a write that fails with a network error even if the browser says online', async () => {
    const { make, net } = setup();
    const store = make();
    const [list] = await store.listLists();
    await store.listItems(list!.id);
    net.down = true;
    const temp = await store.addItem(list!.id, { name: 'Tea' });
    expect(isTempId(temp.id)).toBe(true);
    expect(store.sync!.getStatus()).toMatchObject({ online: false, pending: 1 });
  });

  it('drops a change the server rejects so the rest still sync', async () => {
    const { server, make, goOffline, goOnline } = setup();
    const store = make();
    const [list] = await store.listLists();
    const items = await store.listItems(list!.id);
    goOffline();
    await store.updateItem(items[0]!.id, { checked: true });
    await store.addItem(list!.id, { name: 'Lemons' });
    await server.deleteItem(items[0]!.id); // someone else removed it meanwhile

    await goOnline(store);
    const status = store.sync!.getStatus();
    expect(status.pending).toBe(0);
    expect(status.lastError).toMatch(/not found/i);
    expect((await server.listItems(list!.id)).map((i) => i.name)).toContain('Lemons');
  });

  it('serves cached lists offline and explains when nothing is cached', async () => {
    const { make, goOffline } = setup();
    const store = make();
    const lists = await store.listLists();
    goOffline();
    expect(await store.listLists()).toEqual(lists);
    await expect(store.listItems('never-opened')).rejects.toThrow(/offline/i);
  });
});

describe('isNetworkError', () => {
  it('recognises fetch failures', () => {
    expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isNetworkError({ message: 'TypeError: Failed to fetch' })).toBe(true);
    expect(isNetworkError(new Error('new row violates row-level security'))).toBe(false);
  });
});
