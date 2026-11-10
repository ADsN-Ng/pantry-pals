import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { createDemoStore } from '../data/demoStore';
import { setStoreForTests } from '../data';
import { ActivityUnavailableError, type GroceryStore } from '../data/store';

describe('activity feed (demo store)', () => {
  beforeEach(() => localStorage.clear());

  it('records adds, ticks, unticks and removals, newest first', async () => {
    const store = createDemoStore();
    const [list] = await store.listLists();
    const eggs = await store.addItem(list!.id, { name: 'Eggs', category: 'Dairy' });
    await store.updateItem(eggs.id, { checked: true });
    await store.updateItem(eggs.id, { checked: true }); // no change, no event
    await store.updateItem(eggs.id, { note: 'free range' }); // not a tick, no event
    await store.updateItem(eggs.id, { checked: false });
    await store.deleteItem(eggs.id);

    const feed = await store.listActivity(list!.id);
    const eggEvents = feed.filter((e) => e.itemName === 'Eggs').map((e) => e.kind);
    expect(eggEvents).toEqual(['removed', 'unchecked', 'checked', 'added']);
    expect(feed[0]).toMatchObject({ actorName: 'You', itemCategory: 'Dairy' });
  });

  it('seeds the starter list with its adds and respects the limit', async () => {
    const store = createDemoStore();
    const [list] = await store.listLists();
    expect((await store.listActivity(list!.id)).map((e) => e.itemName).sort()).toEqual([
      'Bananas',
      'Oat milk',
    ]);
    expect(await store.listActivity(list!.id, 1)).toHaveLength(1);
  });
});

describe('activity tab', () => {
  beforeEach(() => localStorage.clear());

  it('shows who ticked what', async () => {
    setStoreForTests(createDemoStore());
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    await user.click(await screen.findByRole('link', { name: /open list/i }));
    await user.click(await screen.findByRole('button', { name: /tick off bananas/i }));
    await screen.findByRole('button', { name: /mark bananas as needed/i });

    await user.click(screen.getByRole('tab', { name: /activity/i }));
    const feed = await screen.findByRole('list', { name: /recent activity/i });
    expect(feed.textContent).toMatch(/You ticked off .*Bananas/);
  });

  it('explains when the server has no activity table yet', async () => {
    const demo = createDemoStore();
    const store: GroceryStore = {
      ...demo,
      listActivity: () => Promise.reject(new ActivityUnavailableError()),
    };
    setStoreForTests(store);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    await user.click(await screen.findByRole('link', { name: /open list/i }));
    expect(await screen.findByText('Bananas')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /activity/i }));
    expect(screen.getByRole('note')).toHaveTextContent(/0002_activity\.sql/);
  });
});
