-- Management tracker · items, notes and phone alerts
-- متابعة الإدارة · المهام والملاحظات وتنبيهات الجوال
-- Run once in Supabase: SQL Editor -> New query -> paste all of this -> Run.
-- Safe to run again. Needs schema.sql first (it uses public.platform_admins / is_platform_admin()).
-- Phone alerts: every new item, change and note is pushed by the database itself to an ntfy topic.
-- The topic name is made here at random and only signed-in tracker members can read it.

create extension if not exists pg_net with schema extensions;

-- 1. tables
create table if not exists public.tracker_people (
  email    text primary key check (email = lower(email)),
  name     text not null default '',
  added_at timestamptz not null default now()
);

create table if not exists public.tracker_items (
  id             bigint generated always as identity primary key,
  title          text not null check (length(trim(title)) > 0),
  category       text not null default 'General',
  owner_name     text not null default '',
  priority       text not null default 'Medium' check (priority in ('High','Medium','Low')),
  status         text not null default 'Not started' check (status in ('Not started','In progress','Waiting','Blocked','Done')),
  due            date,
  progress       int  not null default 0 check (progress between 0 and 100),
  latest_update  text not null default '',
  needs_decision boolean not null default false,
  created_at     timestamptz not null default now(),
  created_by     text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  updated_at     timestamptz not null default now(),
  updated_by     text not null default lower(coalesce(auth.jwt() ->> 'email', ''))
);

create table if not exists public.tracker_notes (
  id      bigint generated always as identity primary key,
  item_id bigint not null references public.tracker_items on delete cascade,
  body    text not null check (length(trim(body)) > 0),
  by_email text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  at      timestamptz not null default now()
);
create index if not exists tracker_notes_item on public.tracker_notes (item_id, at);

create table if not exists public.tracker_log (
  id      bigint generated always as identity primary key,
  item_id bigint references public.tracker_items on delete set null,
  by_email text not null,
  what    text not null,
  at      timestamptz not null default now()
);
create index if not exists tracker_log_at on public.tracker_log (at desc);

-- one row: the ntfy topic. No policy lets anyone read this table directly.
create table if not exists public.tracker_settings (
  id    int primary key default 1 check (id = 1),
  topic text not null,
  site  text not null default 'https://teals1998.github.io/matchcentre-sa/tracker.html'
);
insert into public.tracker_settings (topic)
  values ('mgmt-tracker-' || substr(md5(random()::text || clock_timestamp()::text), 1, 20))
  on conflict (id) do nothing;

-- the platform admin (Tareem) is always a member
insert into public.tracker_people (email, name)
  select lower(u.email), 'Tareem' from public.platform_admins a join auth.users u on u.id = a.user_id
  where u.email is not null
  on conflict (email) do nothing;

-- 2. helpers
create or replace function public.is_tracker_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_platform_admin()
      or exists (select 1 from public.tracker_people where email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

create or replace function public.tracker_topic() returns text
language sql stable security definer set search_path = '' as $$
  select case when public.is_tracker_member() then (select topic from public.tracker_settings where id = 1) end;
$$;

create or replace function public.tracker_who(p_email text) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif((select name from public.tracker_people where email = lower(p_email)), ''), split_part(p_email, '@', 1));
$$;

-- push one alert to every phone subscribed to the topic (pg_net sends it after the transaction commits)
create or replace function public.tracker_push(p_title text, p_message text, p_priority int, p_tags text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.tracker_settings;
begin
  select * into s from public.tracker_settings where id = 1;
  if s.topic is null then return; end if;
  perform net.http_post(
    url := 'https://ntfy.sh',
    body := jsonb_build_object('topic', s.topic, 'title', left(p_title, 200), 'message', left(p_message, 3000),
                               'priority', p_priority, 'tags', to_jsonb(p_tags), 'click', s.site),
    headers := '{"Content-Type":"application/json"}'::jsonb);
end; $$;

-- 3. what changed -> log + phone alert
create or replace function public.tracker_items_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who text; parts text[] := '{}'; pr int := 3; tags text[] := array['clipboard'];
begin
  who := public.tracker_who(coalesce(nullif(lower(auth.jwt() ->> 'email'), ''), new.updated_by));
  if tg_op = 'INSERT' then
    parts := array['Status: ' || new.status, 'Priority: ' || new.priority];
    if new.owner_name <> '' then parts := parts || ('Owner: ' || new.owner_name); end if;
    if new.due is not null then parts := parts || ('Due: ' || to_char(new.due, 'DD Mon YYYY')); end if;
    if new.latest_update <> '' then parts := parts || new.latest_update; end if;
    if new.needs_decision then parts := parts || 'Needs a management decision'::text; pr := 4; tags := array['warning']; end if;
    insert into public.tracker_log (item_id, by_email, what) values (new.id, who, 'added ' || new.title);
    perform public.tracker_push('New: ' || new.title, who || ' added it' || E'\n' || array_to_string(parts, E'\n'), pr, tags);
    return new;
  end if;
  if new.status        is distinct from old.status        then parts := parts || ('Status: ' || old.status || ' → ' || new.status); end if;
  if new.priority      is distinct from old.priority      then parts := parts || ('Priority: ' || old.priority || ' → ' || new.priority); end if;
  if new.owner_name    is distinct from old.owner_name    then parts := parts || ('Owner: ' || coalesce(nullif(new.owner_name, ''), '—')); end if;
  if new.due           is distinct from old.due           then parts := parts || ('Due: ' || coalesce(to_char(new.due, 'DD Mon YYYY'), 'none')); end if;
  if new.progress      is distinct from old.progress      then parts := parts || ('Progress: ' || old.progress || '% → ' || new.progress || '%'); end if;
  if new.title         is distinct from old.title         then parts := parts || ('Renamed from: ' || old.title); end if;
  if new.category      is distinct from old.category      then parts := parts || ('Category: ' || new.category); end if;
  if new.latest_update is distinct from old.latest_update and new.latest_update <> '' then parts := parts || ('Update: ' || new.latest_update); end if;
  if new.needs_decision is distinct from old.needs_decision then
    parts := parts || (case when new.needs_decision then 'Needs a management decision' else 'Decision no longer needed' end);
  end if;
  if cardinality(parts) = 0 then return new; end if;
  if new.status = 'Blocked' or (new.needs_decision and not old.needs_decision) then pr := 4; tags := array['warning']; end if;
  if new.status = 'Done' and old.status <> 'Done' then tags := array['white_check_mark']; end if;
  insert into public.tracker_log (item_id, by_email, what) values (new.id, who, array_to_string(parts, ' · '));
  perform public.tracker_push(new.title, who || ' updated it' || E'\n' || array_to_string(parts, E'\n'), pr, tags);
  return new;
end; $$;

create or replace function public.tracker_items_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(nullif(lower(auth.jwt() ->> 'email'), ''), new.updated_by);
  if new.status = 'Done' then new.progress := 100; end if;
  return new;
end; $$;

create or replace function public.tracker_items_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who text := public.tracker_who(coalesce(lower(auth.jwt() ->> 'email'), ''));
begin
  insert into public.tracker_log (item_id, by_email, what) values (null, who, 'deleted ' || old.title);
  perform public.tracker_push('Deleted: ' || old.title, who || ' deleted it', 3, array['wastebasket']);
  return old;
end; $$;

create or replace function public.tracker_notes_added() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who text := public.tracker_who(new.by_email); t text;
begin
  select title into t from public.tracker_items where id = new.item_id;
  insert into public.tracker_log (item_id, by_email, what) values (new.item_id, who, 'note: ' || left(new.body, 200));
  perform public.tracker_push('Note · ' || coalesce(t, ''), who || ': ' || new.body, 4, array['speech_balloon']);
  return new;
end; $$;

drop trigger if exists tracker_items_stamp on public.tracker_items;
create trigger tracker_items_stamp before update on public.tracker_items for each row execute function public.tracker_items_stamp();
drop trigger if exists tracker_items_changed on public.tracker_items;
create trigger tracker_items_changed after insert or update on public.tracker_items for each row execute function public.tracker_items_changed();
drop trigger if exists tracker_items_removed on public.tracker_items;
create trigger tracker_items_removed after delete on public.tracker_items for each row execute function public.tracker_items_removed();
drop trigger if exists tracker_notes_added on public.tracker_notes;
create trigger tracker_notes_added after insert on public.tracker_notes for each row execute function public.tracker_notes_added();

-- 4. row level security: members only
alter table public.tracker_people   enable row level security;
alter table public.tracker_items    enable row level security;
alter table public.tracker_notes    enable row level security;
alter table public.tracker_log      enable row level security;
alter table public.tracker_settings enable row level security;

drop policy if exists "members read people" on public.tracker_people;
create policy "members read people" on public.tracker_people for select to authenticated using (public.is_tracker_member());
drop policy if exists "owner adds people" on public.tracker_people;
create policy "owner adds people" on public.tracker_people for insert to authenticated with check (public.is_platform_admin());
drop policy if exists "owner removes people" on public.tracker_people;
create policy "owner removes people" on public.tracker_people for delete to authenticated using (public.is_platform_admin());

drop policy if exists "members read items" on public.tracker_items;
create policy "members read items" on public.tracker_items for select to authenticated using (public.is_tracker_member());
drop policy if exists "members add items" on public.tracker_items;
create policy "members add items" on public.tracker_items for insert to authenticated with check (public.is_tracker_member());
drop policy if exists "members change items" on public.tracker_items;
create policy "members change items" on public.tracker_items for update to authenticated using (public.is_tracker_member()) with check (public.is_tracker_member());
drop policy if exists "owner deletes items" on public.tracker_items;
create policy "owner deletes items" on public.tracker_items for delete to authenticated using (public.is_platform_admin());

drop policy if exists "members read notes" on public.tracker_notes;
create policy "members read notes" on public.tracker_notes for select to authenticated using (public.is_tracker_member());
drop policy if exists "members add notes" on public.tracker_notes;
create policy "members add notes" on public.tracker_notes for insert to authenticated
  with check (public.is_tracker_member() and by_email = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "members read log" on public.tracker_log;
create policy "members read log" on public.tracker_log for select to authenticated using (public.is_tracker_member());

revoke all on public.tracker_people, public.tracker_items, public.tracker_notes, public.tracker_log, public.tracker_settings from anon;
revoke all on public.tracker_settings from authenticated;
revoke all on public.tracker_log from authenticated;
grant select on public.tracker_log to authenticated;
grant select, insert, delete on public.tracker_people to authenticated;
grant select, insert, update, delete on public.tracker_items to authenticated;
grant select, insert on public.tracker_notes to authenticated;
revoke all on function public.tracker_push(text, text, int, text[]) from public, anon, authenticated;
revoke all on function public.tracker_topic() from public, anon;
grant execute on function public.tracker_topic() to authenticated;

-- 5. live updates in the open page
do $$ begin
  alter publication supabase_realtime add table public.tracker_items, public.tracker_notes;
exception when others then null; end $$;
