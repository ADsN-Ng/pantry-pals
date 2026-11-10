-- Pantry Pals: per-list activity feed
-- Run this in the Supabase SQL editor after 0001_init.sql. It is safe to run twice.
--
-- A trigger on items writes one row per add, tick, untick and removal, so the
-- feed is complete even for edits made by other devices. Clients can only read
-- it; nobody can insert or change activity directly.

create table if not exists public.activity (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  item_id uuid,
  item_name text not null,
  item_category text not null default 'Other',
  kind text not null check (kind in ('added', 'checked', 'unchecked', 'removed')),
  actor_id uuid references auth.users (id) on delete set null,
  actor_name text not null,
  -- clock_timestamp keeps several changes in one transaction in order.
  created_at timestamptz not null default clock_timestamp()
);

create index if not exists activity_list_created_idx
  on public.activity (list_id, created_at desc);

alter table public.activity enable row level security;

drop policy if exists "Members can read activity" on public.activity;
create policy "Members can read activity"
  on public.activity for select
  to authenticated
  using (public.is_list_member(list_id));

-- Read-only for clients. Rows are written by the trigger below.
revoke all on public.activity from anon, authenticated;
grant select on public.activity to authenticated;

create or replace function public.log_item_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.items;
  v_kind text;
  v_actor uuid := auth.uid();
  v_name text;
begin
  if tg_op = 'INSERT' then
    v_row := new;
    v_kind := 'added';
  elsif tg_op = 'UPDATE' then
    if new.checked is not distinct from old.checked then
      return new;
    end if;
    v_row := new;
    v_kind := case when new.checked then 'checked' else 'unchecked' end;
  else
    v_row := old;
    v_kind := 'removed';
    -- Skip rows removed because the whole list was deleted.
    if not exists (select 1 from public.lists where id = old.list_id) then
      return old;
    end if;
  end if;

  select m.display_name into v_name
  from public.list_members m
  where m.list_id = v_row.list_id
    and m.user_id = v_actor;

  v_name := coalesce(
    v_name,
    case
      when v_kind = 'added' then v_row.added_by_name
      when v_kind = 'checked' then v_row.checked_by_name
    end,
    'Someone'
  );

  insert into public.activity (list_id, item_id, item_name, item_category, kind, actor_id, actor_name)
  values (v_row.list_id, v_row.id, v_row.name, v_row.category, v_kind, v_actor, v_name);

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.log_item_activity() from public;

drop trigger if exists items_activity_insert on public.items;
create trigger items_activity_insert
  after insert on public.items
  for each row execute function public.log_item_activity();

drop trigger if exists items_activity_update on public.items;
create trigger items_activity_update
  after update of checked on public.items
  for each row execute function public.log_item_activity();

drop trigger if exists items_activity_delete on public.items;
create trigger items_activity_delete
  after delete on public.items
  for each row execute function public.log_item_activity();

-- Realtime (skipped if the table is already published)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activity'
  ) then
    alter publication supabase_realtime add table public.activity;
  end if;
end;
$$;
