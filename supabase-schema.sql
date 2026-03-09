-- Two Pair - Database Schema
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/ryxrgbvymudmqqpefmmf/sql/new

-- Groups ("tables")
create table tp_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  join_code text unique not null,
  host_token text not null,
  created_at timestamptz default now()
);

-- Friends (the roster for a group)
create table tp_friends (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references tp_groups(id) on delete cascade,
  name text not null,
  photo_url text,
  color text not null,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- Players (session identity)
create table tp_players (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references tp_groups(id) on delete cascade,
  friend_id uuid references tp_friends(id),
  display_name text not null,
  player_token text unique not null,
  is_host boolean default false,
  joined_at timestamptz default now()
);

-- Rounds
create table tp_rounds (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references tp_groups(id) on delete cascade,
  scenario_key text not null,
  status text default 'open' check (status in ('open', 'revealed')),
  created_at timestamptz default now()
);

-- Submissions
create table tp_submissions (
  id uuid primary key default gen_random_uuid(),
  round_id uuid references tp_rounds(id) on delete cascade,
  player_id uuid references tp_players(id) on delete cascade,
  submitted_at timestamptz default now(),
  unique(round_id, player_id)
);

-- Pairings
create table tp_pairings (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid references tp_submissions(id) on delete cascade,
  friend_1_id uuid references tp_friends(id),
  friend_2_id uuid references tp_friends(id),
  reason_1 text,
  reason_2 text,
  reason_3 text,
  sort_order int default 0
);

-- Reactions
create table tp_reactions (
  id uuid primary key default gen_random_uuid(),
  pairing_id uuid references tp_pairings(id) on delete cascade,
  player_id uuid references tp_players(id) on delete cascade,
  reaction_type text not null,
  created_at timestamptz default now(),
  unique(pairing_id, player_id, reaction_type)
);

-- Enable realtime
alter publication supabase_realtime add table tp_rounds;
alter publication supabase_realtime add table tp_submissions;
alter publication supabase_realtime add table tp_reactions;
alter publication supabase_realtime add table tp_players;

-- RLS
alter table tp_groups enable row level security;
alter table tp_friends enable row level security;
alter table tp_players enable row level security;
alter table tp_rounds enable row level security;
alter table tp_submissions enable row level security;
alter table tp_pairings enable row level security;
alter table tp_reactions enable row level security;

-- Open policies (casual game, no auth)
create policy "tp_groups_select" on tp_groups for select using (true);
create policy "tp_groups_insert" on tp_groups for insert with check (true);
create policy "tp_groups_update" on tp_groups for update using (true);

create policy "tp_friends_select" on tp_friends for select using (true);
create policy "tp_friends_insert" on tp_friends for insert with check (true);
create policy "tp_friends_update" on tp_friends for update using (true);
create policy "tp_friends_delete" on tp_friends for delete using (true);

create policy "tp_players_select" on tp_players for select using (true);
create policy "tp_players_insert" on tp_players for insert with check (true);

create policy "tp_rounds_select" on tp_rounds for select using (true);
create policy "tp_rounds_insert" on tp_rounds for insert with check (true);
create policy "tp_rounds_update" on tp_rounds for update using (true);

create policy "tp_submissions_select" on tp_submissions for select using (true);
create policy "tp_submissions_insert" on tp_submissions for insert with check (true);

create policy "tp_pairings_select" on tp_pairings for select using (true);
create policy "tp_pairings_insert" on tp_pairings for insert with check (true);

create policy "tp_reactions_select" on tp_reactions for select using (true);
create policy "tp_reactions_insert" on tp_reactions for insert with check (true);
create policy "tp_reactions_delete" on tp_reactions for delete using (true);
