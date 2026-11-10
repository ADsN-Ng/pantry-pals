import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { createDemoStore } from '../data/demoStore';
import { createOfflineStore } from '../data/offlineStore';
import { setStoreForTests } from '../data';

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', { value, configurable: true });
  window.dispatchEvent(new Event(value ? 'online' : 'offline'));
}

describe('online/offline indicator', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => setOnline(true));

  it('shows when the browser goes offline and hides when back', async () => {
    setStoreForTests(createDemoStore());
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: /my lists/i });
    expect(screen.queryByText(/^offline$/i)).not.toBeInTheDocument();

    act(() => setOnline(false));
    expect(await screen.findByText(/^offline$/i)).toBeInTheDocument();

    act(() => setOnline(true));
    expect(screen.queryByText(/^offline$/i)).not.toBeInTheDocument();
  });

  it('counts changes waiting to sync', async () => {
    const events = new EventTarget();
    let online = true;
    const store = createOfflineStore(createDemoStore(), {
      storageKey: 'test.indicator',
      isOnline: () => online,
      events,
    });
    setStoreForTests(store);
    const [list] = await store.listLists();
    await store.listItems(list!.id);

    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: /my lists/i });

    online = false;
    await act(async () => {
      events.dispatchEvent(new Event('offline'));
      await store.addItem(list!.id, { name: 'Milk' });
    });
    expect(await screen.findByText(/offline · 1 to sync/i)).toBeInTheDocument();
  });
});
