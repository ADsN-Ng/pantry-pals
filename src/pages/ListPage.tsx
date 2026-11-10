import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ItemRow } from '../components/ItemRow';
import { AddItemForm } from '../components/AddItemForm';
import { CategorySection } from '../components/CategorySection';
import { MemberAvatars } from '../components/MemberAvatars';
import { Icon } from '../components/Icon';
import { useStoreContext } from '../context/StoreContext';
import { CATEGORIES, type GroceryItem, type GroceryList, type ListMember } from '../types/models';

export function ListPage() {
  const { listId = '' } = useParams();
  const { store } = useStoreContext();
  const [list, setList] = useState<GroceryList | null>(null);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [members, setMembers] = useState<ListMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(async () => {
    if (!listId) return;
    try {
      setError(null);
      const [nextList, nextItems, nextMembers] = await Promise.all([
        store.getList(listId),
        store.listItems(listId),
        store.listMembers(listId),
      ]);
      setList(nextList);
      setItems(nextItems);
      setMembers(nextMembers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load list');
    } finally {
      setLoading(false);
    }
  }, [store, listId]);

  useEffect(() => {
    void refresh();
    return store.subscribe((event) => {
      if (event.type === 'lists') void refresh();
      if (event.type === 'items' && event.listId === listId) void refresh();
      if (event.type === 'members' && event.listId === listId) void refresh();
    });
  }, [store, listId, refresh]);

  const grouped = useMemo(() => {
    const open = items.filter((i) => !i.checked);
    const done = items.filter((i) => i.checked);
    const byCategory = CATEGORIES.map((category) => ({
      category,
      items: open.filter((i) => i.category === category),
    })).filter((group) => group.items.length > 0);
    return { byCategory, done };
  }, [items]);

  const inviteUrl =
    list && typeof window !== 'undefined'
      ? `${window.location.origin}/invite/${list.id}/${list.inviteToken}`
      : '';

  if (loading) {
    return (
      <Layout>
        <LoadingState label="Opening list…" />
      </Layout>
    );
  }

  if (!list) {
    return (
      <Layout backTo="/">
        <EmptyState
          emoji="🔍"
          title="List not found"
          description="You might need an invite link, or the list was deleted."
          action={
            <Link to="/" className="btn-primary">
              Back to my lists
            </Link>
          }
        />
      </Layout>
    );
  }

  const renderRow = (item: GroceryItem) => (
    <ItemRow
      key={item.id}
      item={item}
      onToggle={async (target) => {
        await store.updateItem(target.id, { checked: !target.checked });
        await refresh();
      }}
      onDelete={async (target) => {
        if (!window.confirm(`Remove “${target.name}”?`)) return;
        await store.deleteItem(target.id);
        await refresh();
      }}
      onSave={async (target, patch) => {
        await store.updateItem(target.id, patch);
        await refresh();
      }}
    />
  );

  return (
    <Layout
      title={list.name}
      backTo="/"
      bottomBar={
        <AddItemForm
          onAdd={async (input) => {
            await store.addItem(list.id, input);
            await refresh();
          }}
        />
      }
    >
      <section className="card mb-5 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold tracking-tight text-ink">{list.name}</h1>
            <p className="mt-0.5 text-xs text-subtle">
              {members.length} member{members.length === 1 ? '' : 's'}
              {members.length > 0 ? ` · ${members.map((m) => m.displayName).join(', ')}` : ''}
            </p>
          </div>
          <MemberAvatars members={members} />
        </div>
        <button
          type="button"
          className="btn-secondary mt-3 w-full"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(inviteUrl);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            } catch {
              window.prompt('Copy this invite link', inviteUrl);
            }
          }}
        >
          <Icon name={copied ? 'check' : 'share'} />
          <span aria-live="polite">{copied ? 'Copied!' : 'Copy invite link'}</span>
        </button>
      </section>

      {error ? (
        <p className="mb-4 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          emoji="🛒"
          title="List is empty"
          description="Add milk, eggs, or whatever you need below. Your pals will see updates live."
        />
      ) : (
        <div className="space-y-6">
          {grouped.byCategory.map((group) => (
            <CategorySection
              key={group.category}
              category={group.category}
              count={group.items.length}
            >
              {group.items.map(renderRow)}
            </CategorySection>
          ))}

          {grouped.done.length > 0 ? (
            <section aria-labelledby="bought-heading">
              <h2
                id="bought-heading"
                className="mb-2 flex items-center gap-2 px-1 text-sm font-bold text-subtle"
              >
                <span
                  aria-hidden
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-soft text-base"
                >
                  ✅
                </span>
                Bought ({grouped.done.length})
              </h2>
              <ul className="space-y-2">{grouped.done.map(renderRow)}</ul>
            </section>
          ) : null}
        </div>
      )}
    </Layout>
  );
}
