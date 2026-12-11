-- EasyHeft – Datenbank (Etappe 1, Ausbilder-Rolle schon vorbereitet)
-- Einmal komplett in Supabase unter "SQL Editor" einfügen und "Run" drücken.

-- 1) Profile: eine Zeile pro Konto (Azubi ODER Ausbilder)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'azubi' check (role in ('azubi','ausbilder')),
  first_name text not null default '',
  last_name text not null default '',
  -- Ausbildung (nur Azubi)
  beruf text,
  start_date date,                -- Ausbildungsbeginn (1. des Monats)
  duration_months int,            -- z. B. 36
  write_from date,                -- ab wann in der App geschrieben wird (Montag)
  weekend_mode text default 'nie' check (weekend_mode in ('nie','manchmal','regel')),
  -- Betrieb
  betrieb text,
  kammer text default 'HWK' check (kammer in ('HWK','IHK')),
  ausbilder_name text,
  ausbilder_email text,
  abgabe_tag text default 'Fr',
  abgabe_rhythmus_wochen int not null default 1,  -- Etappe 4: legt der Betrieb fest
  trainer_id uuid references public.profiles(id) on delete set null, -- Etappe 4: genau EIN Ausbilder
  setup_done boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2) Wochen: Baustelle + Abgabe-Status
create table if not exists public.weeks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,       -- Montag der Woche
  site text not null default '',
  status text not null default 'entwurf' check (status in ('entwurf','abgegeben','bestaetigt','zurueck')),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  feedback text,
  primary key (user_id, week_start)
);

-- 3) Tage: ein Eintrag pro Tag
create table if not exists public.day_entries (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  place text not null default 'Betrieb' check (place in ('Betrieb','Berufsschule','Überbetrieblich','Urlaub','Krank')),
  hours numeric(4,1) not null default 8,
  text text not null default '',
  notes text not null default '',     -- Stichpunkte (für Etappe 2: KI)
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Hilfsfunktion: Ist die Woche zu einem Tag gesperrt (abgegeben/bestätigt)?
create or replace function public.week_locked(uid uuid, d date) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.weeks w
    where w.user_id = uid
      and w.week_start = d - ((extract(isodow from d)::int) - 1)
      and w.status in ('abgegeben','bestaetigt')
  );
$$;

-- Neues Konto -> Profil automatisch anlegen (Rolle aus der Registrierung)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'role',''), 'azubi'))
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Sicherheit: Jeder sieht nur seine eigenen Daten
alter table public.profiles enable row level security;
alter table public.weeks enable row level security;
alter table public.day_entries enable row level security;

drop policy if exists "eigenes Profil lesen" on public.profiles;
create policy "eigenes Profil lesen" on public.profiles for select using (auth.uid() = id);
drop policy if exists "eigenes Profil ändern" on public.profiles;
create policy "eigenes Profil ändern" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "eigenes Profil anlegen" on public.profiles;
create policy "eigenes Profil anlegen" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "eigene Wochen lesen" on public.weeks;
create policy "eigene Wochen lesen" on public.weeks for select using (auth.uid() = user_id);
drop policy if exists "eigene Wochen anlegen" on public.weeks;
create policy "eigene Wochen anlegen" on public.weeks for insert with check (auth.uid() = user_id and status = 'entwurf');
drop policy if exists "eigene Wochen ändern (nur Entwurf)" on public.weeks;
create policy "eigene Wochen ändern (nur Entwurf)" on public.weeks for update
  using (auth.uid() = user_id and status in ('entwurf','zurueck'))
  with check (auth.uid() = user_id and status in ('entwurf','zurueck','abgegeben'));

drop policy if exists "eigene Tage lesen" on public.day_entries;
create policy "eigene Tage lesen" on public.day_entries for select using (auth.uid() = user_id);
drop policy if exists "eigene Tage anlegen" on public.day_entries;
create policy "eigene Tage anlegen" on public.day_entries for insert
  with check (auth.uid() = user_id and not public.week_locked(user_id, day));
drop policy if exists "eigene Tage ändern" on public.day_entries;
create policy "eigene Tage ändern" on public.day_entries for update
  using (auth.uid() = user_id and not public.week_locked(user_id, day))
  with check (auth.uid() = user_id and not public.week_locked(user_id, day));
drop policy if exists "eigene Tage löschen" on public.day_entries;
create policy "eigene Tage löschen" on public.day_entries for delete
  using (auth.uid() = user_id and not public.week_locked(user_id, day));

-- Zugriff für die App freigeben (die Regeln oben bestimmen, wer was sieht)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.weeks, public.day_entries to authenticated;
grant execute on function public.week_locked(uuid, date) to authenticated;
