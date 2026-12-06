-- Quest Board schema. Run once in Supabase: SQL Editor > New query > Run.

create table if not exists public.quests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  status      text not null default 'open' check (status in ('open', 'claimed', 'done')),
  created_at  timestamptz not null default now()
);

create index if not exists quests_user_id_idx on public.quests(user_id);

alter table public.quests enable row level security;

-- Reading is PUBLIC: anyone (even logged out) may browse the board.
create policy "quests_select_public" on public.quests
  for select using (true);

-- Writing is PRIVATE: you may only create rows stamped with your own id...
create policy "quests_insert_own" on public.quests
  for insert to authenticated
  with check (auth.uid() = user_id);

-- ...and only change or remove rows you own.
-- "using" picks which existing rows you can touch; "with check" stops you
-- from handing a row to someone else by editing user_id.
create policy "quests_update_own" on public.quests
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "quests_delete_own" on public.quests
  for delete to authenticated
  using (auth.uid() = user_id);
