create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  device_id text not null unique,
  created_at timestamptz default now()
);

create table if not exists matches (
  id text primary key,
  stage text not null,
  match_date date not null,
  kickoff_time timestamptz not null,
  team_a text not null,
  team_b text not null,
  team_a_flag text default '',
  team_b_flag text default '',
  status text default 'scheduled',
  winner text
);

create table if not exists predictions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references players(id) on delete cascade,
  match_id text references matches(id) on delete cascade,
  pick text not null,
  created_at timestamptz default now(),
  unique(player_id, match_id)
);

alter table players enable row level security;
alter table matches enable row level security;
alter table predictions enable row level security;

drop policy if exists "players open" on players;
drop policy if exists "matches read" on matches;
drop policy if exists "predictions open" on predictions;
create policy "players open" on players for all using (true) with check (true);
create policy "matches read" on matches for all using (true) with check (true);
create policy "predictions open" on predictions for all using (true) with check (true);

insert into matches (id,stage,match_date,kickoff_time,team_a,team_b,team_a_flag,team_b_flag,status) values
('qf1','Quarter Final','2026-07-09','2026-07-09T23:00:00+03:00','France','Morocco','🇫🇷','🇲🇦','scheduled'),
('qf2','Quarter Final','2026-07-10','2026-07-10T22:00:00+03:00','Spain','Belgium','🇪🇸','🇧🇪','scheduled'),
('qf3','Quarter Final','2026-07-12','2026-07-12T00:00:00+03:00','Norway','England','🇳🇴','🏴','scheduled'),
('qf4','Quarter Final','2026-07-12','2026-07-12T04:00:00+03:00','Argentina/Egypt','Switzerland/Colombia','🏆','🏆','scheduled'),
('sf1','Semi Final','2026-07-14','2026-07-14T22:00:00+03:00','Winner QF1','Winner QF2','🏆','🏆','scheduled'),
('sf2','Semi Final','2026-07-15','2026-07-15T22:00:00+03:00','Winner QF3','Winner QF4','🏆','🏆','scheduled'),
('third','3rd Place','2026-07-18','2026-07-19T00:00:00+03:00','Loser SF1','Loser SF2','🏆','🏆','scheduled'),
('final','Final','2026-07-19','2026-07-19T22:00:00+03:00','Winner SF1','Winner SF2','🏆','🏆','scheduled')
on conflict (id) do nothing;
