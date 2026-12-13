-- EasyHeft – Etappe 4: Ausbilder-Konto (Verbinden per Code, Abgabe, Bestätigen/Feedback)
-- Einmal komplett in Supabase unter "SQL Editor" einfügen und "Run" drücken.
-- Kann gefahrlos mehrfach ausgeführt werden. Bestehende Daten bleiben erhalten.

-- 1) Neue Spalten
alter table public.profiles add column if not exists invite_code text unique;
alter table public.weeks add column if not exists reviewed_by_name text;

-- 2) Schutz: Rolle, Ausbilder-Verbindung, Code und (wenn verbunden) Abgaberegel
--    darf man nicht selbst ändern, nur über die Funktionen unten.
create or replace function public.guard_profile() returns trigger
language plpgsql set search_path = public as $$
begin
  if coalesce(current_setting('easyheft.trusted', true), '') <> '1' then
    if new.role is distinct from old.role
       or new.trainer_id is distinct from old.trainer_id
       or new.invite_code is distinct from old.invite_code
       or (old.trainer_id is not null and (new.abgabe_tag is distinct from old.abgabe_tag
           or new.abgabe_rhythmus_wochen is distinct from old.abgabe_rhythmus_wochen)) then
      raise exception 'Diese Angaben legt dein Ausbilder fest.';
    end if;
  end if;
  return new;
end; $$;
drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

-- 3) Ausbilder: eigenen 6-stelligen Code holen (wird beim ersten Mal erzeugt)
create or replace function public.my_invite_code() returns text
language plpgsql security definer set search_path = public as $$
declare c text; r text;
begin
  select role, invite_code into r, c from profiles where id = auth.uid();
  if r is distinct from 'ausbilder' then raise exception 'Nur für Ausbilder.'; end if;
  if c is null then
    perform set_config('easyheft.trusted', '1', true);
    loop
      c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
            from generate_series(1, 6));
      begin
        update profiles set invite_code = c where id = auth.uid();
        exit;
      exception when unique_violation then -- Code schon vergeben: neu würfeln
      end;
    end loop;
    perform set_config('easyheft.trusted', '', true);
  end if;
  return c;
end; $$;

-- 4) Azubi: mit Ausbilder verbinden (übernimmt Abgabetag + Rhythmus des Betriebs)
create or replace function public.connect_trainer(code text) returns text
language plpgsql security definer set search_path = public as $$
declare t public.profiles; nm text;
begin
  if (select role from profiles where id = auth.uid()) is distinct from 'azubi' then
    raise exception 'Nur Auszubildende können sich verbinden.';
  end if;
  select * into t from profiles where invite_code = upper(regexp_replace(code, '\s', '', 'g')) and role = 'ausbilder';
  if not found then raise exception 'Diesen Code gibt es nicht. Bitte genau abtippen.'; end if;
  nm := nullif(trim(t.first_name || ' ' || t.last_name), '');
  perform set_config('easyheft.trusted', '1', true);
  update profiles set trainer_id = t.id, abgabe_tag = t.abgabe_tag, abgabe_rhythmus_wochen = t.abgabe_rhythmus_wochen,
    ausbilder_name = coalesce(nm, ausbilder_name), betrieb = coalesce(nullif(betrieb, ''), t.betrieb)
  where id = auth.uid();
  perform set_config('easyheft.trusted', '', true);
  return coalesce(nm, 'deinem Ausbilder');
end; $$;

-- 5) Azubi: Verbindung trennen (z. B. Betriebswechsel). Offene Abgaben gehen zurück in den Entwurf.
create or replace function public.disconnect_trainer() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('easyheft.trusted', '1', true);
  update profiles set trainer_id = null where id = auth.uid();
  perform set_config('easyheft.trusted', '', true);
  update weeks set status = 'entwurf', submitted_at = null where user_id = auth.uid() and status = 'abgegeben';
end; $$;

-- 6) Azubi: Wochen abgeben (danach gesperrt)
create or replace function public.submit_weeks(ws date[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if (select trainer_id from profiles where id = auth.uid()) is null then
    raise exception 'Bitte verbinde dich zuerst mit deinem Ausbilder.';
  end if;
  insert into weeks (user_id, week_start, status, submitted_at)
    select auth.uid(), w, 'abgegeben', now() from unnest(ws) as w where extract(isodow from w) = 1
  on conflict (user_id, week_start) do update set status = 'abgegeben', submitted_at = now()
    where weeks.status in ('entwurf', 'zurueck');
  get diagnostics n = row_count;
  return n;
end; $$;

-- 7) Ausbilder: Abgabe bestätigen oder mit Feedback zurückgeben
create or replace function public.review_week(azubi uuid, ws date, ok boolean, fb text) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from profiles where id = auth.uid() and role = 'ausbilder';
  if not found then raise exception 'Nur für Ausbilder.'; end if;
  if not exists (select 1 from profiles where id = azubi and trainer_id = auth.uid()) then
    raise exception 'Dieser Azubi ist nicht mit dir verbunden.';
  end if;
  if not ok and coalesce(trim(fb), '') = '' then
    raise exception 'Bitte schreib kurz dazu, was geändert werden soll.';
  end if;
  update weeks set status = case when ok then 'bestaetigt' else 'zurueck' end,
    reviewed_at = now(), feedback = nullif(trim(fb), ''),
    reviewed_by_name = nullif(trim(me.first_name || ' ' || me.last_name), '')
  where user_id = azubi and week_start = ws and status = 'abgegeben';
  if not found then raise exception 'Diese Woche ist nicht (mehr) abgegeben.'; end if;
end; $$;

-- 8) Ausbilder: Abgaberegel des Betriebs festlegen (gilt für alle verbundenen Azubis)
create or replace function public.set_rhythm(tag text, wochen int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if (select role from profiles where id = auth.uid()) is distinct from 'ausbilder' then raise exception 'Nur für Ausbilder.'; end if;
  if tag not in ('Mo','Di','Mi','Do','Fr') or wochen not between 1 and 4 then raise exception 'Ungültige Abgaberegel.'; end if;
  perform set_config('easyheft.trusted', '1', true);
  update profiles set abgabe_tag = tag, abgabe_rhythmus_wochen = wochen where id = auth.uid() or trainer_id = auth.uid();
  perform set_config('easyheft.trusted', '', true);
end; $$;

-- 9) Was der Ausbilder sehen darf: nur seine Azubis und nur ABGEGEBENE Wochen (kein Live-Einblick in Entwürfe)
create or replace function public.trainer_sees(uid uuid, d date) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles p join weeks w on w.user_id = p.id
    where p.id = uid and p.trainer_id = auth.uid()
      and w.week_start = d - ((extract(isodow from d)::int) - 1)
      and w.status in ('abgegeben','bestaetigt')
  );
$$;

drop policy if exists "Ausbilder sieht seine Azubis" on public.profiles;
create policy "Ausbilder sieht seine Azubis" on public.profiles for select using (trainer_id = auth.uid());
drop policy if exists "Ausbilder sieht Abgaben" on public.weeks;
create policy "Ausbilder sieht Abgaben" on public.weeks for select
  using (status in ('abgegeben','bestaetigt','zurueck')
         and exists (select 1 from public.profiles p where p.id = user_id and p.trainer_id = auth.uid()));
drop policy if exists "Ausbilder liest abgegebene Tage" on public.day_entries;
create policy "Ausbilder liest abgegebene Tage" on public.day_entries for select
  using (public.trainer_sees(user_id, day));

-- 10) Rechte
revoke execute on function public.my_invite_code(), public.connect_trainer(text), public.disconnect_trainer(),
  public.submit_weeks(date[]), public.review_week(uuid, date, boolean, text), public.set_rhythm(text, int),
  public.trainer_sees(uuid, date) from public, anon;
grant execute on function public.my_invite_code(), public.connect_trainer(text), public.disconnect_trainer(),
  public.submit_weeks(date[]), public.review_week(uuid, date, boolean, text), public.set_rhythm(text, int),
  public.trainer_sees(uuid, date) to authenticated;
