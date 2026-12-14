-- Suivi de l'eau (verres par jour) + clé privée pour les raccourcis iPhone.

create table if not exists hydratation (
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  verres integer not null default 0 check (verres >= 0 and verres <= 40),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);
alter table hydratation enable row level security;
drop policy if exists "hydratation_own" on hydratation;
create policy "hydratation_own" on hydratation
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Une clé par utilisatrice ; seule son empreinte SHA-256 est stockée.
create table if not exists raccourcis_cles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cle_hash text not null unique,
  created_at timestamptz not null default now()
);
alter table raccourcis_cles enable row level security;
drop policy if exists "raccourcis_cles_own" on raccourcis_cles;
create policy "raccourcis_cles_own" on raccourcis_cles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

notify pgrst, 'reload schema';
