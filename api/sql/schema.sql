-- Quest Board schema + Row Level Security (Track A).
-- Supabase dashboard: SQL Editor > New query > paste ALL > Run. Safe to re-run.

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

-- Privileges: the publishable-key roles start with nothing in this project.
--   anon          = publishable key, nobody logged in
--   authenticated = publishable key + a logged-in user's token
-- The policies below then decide WHICH rows those privileges reach.
grant select on public.quests to anon, authenticated;
grant insert, update, delete on public.quests to authenticated;

-- Reading is PUBLIC: anyone, even logged out, may browse the board.
drop policy if exists "quests_select_public" on public.quests;
create policy "quests_select_public" on public.quests
  for select to anon, authenticated
  using (true);

-- Writing is PRIVATE. using = which existing rows you may touch;
-- with check = what a new or changed row may look like.
drop policy if exists "quests_insert_own" on public.quests;
create policy "quests_insert_own" on public.quests
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "quests_update_own" on public.quests;
create policy "quests_update_own" on public.quests
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "quests_delete_own" on public.quests;
create policy "quests_delete_own" on public.quests
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Verify: should list 4 policies.
select policyname, cmd, roles from pg_policies where tablename = 'quests';
