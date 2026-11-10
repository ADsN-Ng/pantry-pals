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
import { useToast } from '../context/ToastContext';
import {
  CATEGORIES,
  type ActivityEvent,
  type GroceryItem,
  type GroceryList,
  type ListMember,
} from '../types/models';
import { ActivityFeed } from '../components/ActivityFeed';
import { ProgressBar } from '../components/ProgressBar';
import { UsualsBar } from '../components/UsualsBar';
import { computeUsuals, type Usual } from '../lib/usuals';
import { ActivityUnavailableError } from '../data/store';

export function ListPage() {
  const { listId = '' } = useParams();
  const { store, user } = useStoreContext();
  const toast = useToast();
  const [list, setList] = useState<GroceryList | null>(null);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [members, setMembers] = useState<ListMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'items' | 'activity'>('items');
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [activityNote, setActivityNote] = useState<string | null>(null);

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
      // The feed is optional: a missing migration shouldn't break the list.
      try {
        setActivity(await store.listActivity(listId, 50));
        setActivityNote(null);
      } catch (err) {
        setActivityNote(
          err instanceof ActivityUnavailableError
            ? 'The activity feed is not set up on the server yet. Run supabase/migrations/0002_activity.sql to turn it on.'
            : 'Activity could not be loaded right now.',
        );
      }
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

  const usuals = useMemo(() => computeUsuals(activity, items), [activity, items]);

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

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    }
    await refresh();
  };

  /** Show the change straight away; refresh() reconciles with the store. */
  const patchLocal = (itemId: string, patch: Partial<GroceryItem>) =>
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, ...patch } : i)));

  const toggleItem = (target: GroceryItem) =>
    run(async () => {
      const checked = !target.checked;
      patchLocal(target.id, {
        checked,
        checkedBy: checked ? (user?.id ?? null) : null,
        checkedByName: checked ? (user?.displayName ?? 'You') : null,
      });
      await store.updateItem(target.id, { checked });
      if (checked) {
        toast.show({
          message: `Ticked off ${target.name}`,
          actionLabel: 'Undo',
          onAction: () => run(() => store.updateItem(target.id, { checked: false })),
        });
      }
    });

  const deleteItem = (target: GroceryItem) =>
    run(async () => {
      setItems((prev) => prev.filter((i) => i.id !== target.id));
      await store.deleteItem(target.id);
      toast.show({
        message: `Removed ${target.name}`,
        actionLabel: 'Undo',
        onAction: () =>
          run(() =>
            store.addItem(target.listId, {
              name: target.name,
              quantity: target.quantity,
              note: target.note,
              category: target.category,
              checked: target.checked,
            }),
          ),
      });
    });

  const setQuantity = (target: GroceryItem, quantity: string) =>
    run(() => {
      patchLocal(target.id, { quantity });
      return store.updateItem(target.id, { quantity });
    });

  const addUsual = (usual: Usual) =>
    run(async () => {
      const created = await store.addItem(listId, { name: usual.name, category: usual.category });
      setItems((prev) => (prev.some((i) => i.id === created.id) ? prev : [...prev, created]));
      toast.show({
        message: `Added ${usual.name}`,
        actionLabel: 'Undo',
        onAction: () => run(() => store.deleteItem(created.id)),
      });
    });

  const clearTicked = () =>
    run(async () => {
      const ticked = items.filter((i) => i.checked);
      if (ticked.length === 0) return;
      setItems((prev) => prev.filter((i) => !i.checked));
      for (const item of ticked) await store.deleteItem(item.id);
      toast.show({
        message: `Cleared ${ticked.length} ticked item${ticked.length === 1 ? '' : 's'}`,
        actionLabel: 'Undo',
        onAction: () =>
          run(async () => {
            for (const item of ticked) {
              await store.addItem(item.listId, {
                name: item.name,
                quantity: item.quantity,
                note: item.note,
                category: item.category,
                checked: true,
              });
            }
          }),
      });
    });

  const renderRow = (item: GroceryItem) => (
    <ItemRow
      key={item.id}
      item={item}
      onToggle={toggleItem}
      onDelete={deleteItem}
      onQuantity={setQuantity}
      onSave={(target, patch) =>
        run(() => {
          patchLocal(target.id, patch);
          return store.updateItem(target.id, patch);
        })
      }
    />
  );

  return (
    <Layout
      title={list.name}
      backTo="/"
      bottomBar={
        <AddItemForm
          onAdd={async (input) => {
            const created = await store.addItem(list.id, input);
            setItems((prev) => (prev.some((i) => i.id === created.id) ? prev : [...prev, created]));
            void refresh();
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
        {items.length > 0 ? <ProgressBar done={grouped.done.length} total={items.length} /> : null}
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

      <div
        role="tablist"
        aria-label="List view"
        className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1"
      >
        {(['items', 'activity'] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`panel-${key}`}
            onClick={() => setTab(key)}
            className={`min-h-11 rounded-xl text-sm font-bold transition ${
              tab === key ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'
            }`}
          >
            {key === 'items' ? `Items (${items.length})` : 'Activity'}
          </button>
        ))}
      </div>

      {tab === 'activity' ? (
        <div role="tabpanel" id="panel-activity" aria-labelledby="tab-activity">
          <ActivityFeed events={activity} unavailable={activityNote} />
        </div>
      ) : (
        <div role="tabpanel" id="panel-items" aria-labelledby="tab-items">
          <UsualsBar usuals={usuals} onAdd={addUsual} />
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
                  <div className="mb-2 flex items-center justify-between gap-2 px-1">
                    <h2
                      id="bought-heading"
                      className="flex items-center gap-2 text-sm font-bold text-subtle"
                    >
                      <span
                        aria-hidden
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-soft text-base"
                      >
                        ✅
                      </span>
                      Bought ({grouped.done.length})
                    </h2>
                    <button type="button" className="btn-ghost min-h-11 px-3" onClick={clearTicked}>
                      <Icon name="sweep" className="h-4 w-4" />
                      Clear ticked
                    </button>
                  </div>
                  <ul className="space-y-2">{grouped.done.map(renderRow)}</ul>
                </section>
              ) : null}
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
