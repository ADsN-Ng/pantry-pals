import { useCallback, useEffect, useState } from 'react';
import { Layout } from '../components/Layout';
import { ListCard } from '../components/ListCard';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { useStoreContext } from '../context/StoreContext';
import type { GroceryList } from '../types/models';
import { Icon } from '../components/Icon';

export function HomePage() {
  const { store, user, authLoading } = useStoreContext();
  const [lists, setLists] = useState<GroceryList[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const refresh = useCallback(async () => {
    try {
      setError(null);
      setLists(await store.listLists());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load lists');
    } finally {
      setLoading(false);
    }
  }, [store]);

  useEffect(() => {
    if (authLoading) return;
    void refresh();
    return store.subscribe((event) => {
      if (event.type === 'lists') void refresh();
    });
  }, [store, refresh, authLoading]);

  if (authLoading || loading) {
    return (
      <Layout>
        <LoadingState label="Loading your lists…" />
      </Layout>
    );
  }

  return (
    <Layout>
      <section className="relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 px-5 py-6 text-white shadow-card">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-4 -top-6 text-8xl opacity-20"
        >
          🥕
        </span>
        <p className="text-sm font-semibold text-brand-100">
          {user ? `G'day, ${user.displayName}` : "G'day"} 👋
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight">My lists</h1>
        <p className="mt-1 max-w-xs text-sm text-brand-50">
          Share a list with your pals and tick things off together in the shop.
        </p>
      </section>

      <form
        className="card mb-6 flex gap-2 p-2"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!newName.trim()) return;
          setCreating(true);
          setError(null);
          try {
            await store.createList(newName);
            setNewName('');
            await refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not create list');
          } finally {
            setCreating(false);
          }
        }}
      >
        <label htmlFor="new-list-name" className="sr-only">
          New list name
        </label>
        <input
          id="new-list-name"
          className="field flex-1 border-transparent bg-transparent"
          placeholder="New list, e.g. Weekend BBQ"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button type="submit" disabled={creating} className="btn-primary">
          <Icon name="plus" />
          {creating ? 'Creating…' : 'Create'}
        </button>
      </form>

      {error ? (
        <p className="mb-4 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {lists.length === 0 ? (
        <EmptyState
          emoji="📝"
          title="No lists yet"
          description="Create one above, then invite a friend with the share link."
        />
      ) : (
        <ul className="space-y-3">
          {lists.map((list) => (
            <li key={list.id}>
              <ListCard
                list={list}
                onRename={async (target) => {
                  const next = window.prompt('Rename list', target.name);
                  if (!next || next.trim() === target.name) return;
                  try {
                    await store.renameList(target.id, next);
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Could not rename');
                  }
                }}
                onDelete={async (target) => {
                  if (!window.confirm(`Delete “${target.name}”? This cannot be undone.`)) return;
                  try {
                    await store.deleteList(target.id);
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Could not delete');
                  }
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </Layout>
  );
}
