-- Weekly sync check-ins for every app or agent connected to the skills MCP server.
-- One row per client id (claude-duet, claude-code, gemini, grok, grok-bot, muse, ...), so several
-- surfaces of one platform are tracked apart. Read-only to the publishable key; writes go through
-- note_skill_sync. Check-ins are self-reported (no key), so they drive the dashboard only; the server
-- never lets a stored check-in hide changes from the last 8 days. Additive: the queue tables are untouched.

create table if not exists public.skill_syncs (
  client text primary key check (client ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  platform text check (platform is null or platform ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  method text check (char_length(method) <= 120),
  cadence text check (char_length(cadence) <= 60),
  first_sync timestamptz not null default now(),
  last_sync timestamptz not null default now(),
  syncs integer not null default 1
);

alter table public.skill_syncs enable row level security;
drop policy if exists skill_syncs_read on public.skill_syncs;
create policy skill_syncs_read on public.skill_syncs for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.skill_syncs from anon, authenticated;

create or replace function public.note_skill_sync(p_client text, p_platform text, p_method text, p_cadence text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  prev timestamptz;
begin
  select last_sync into prev from public.skill_syncs where client = p_client;
  -- Check-ins are unauthenticated, so the cap must not be fillable for good: at the cap, clear rows
  -- that checked in once and never came back within a day before refusing a new client.
  if prev is null and (select count(*) from public.skill_syncs) >= 100 then
    delete from public.skill_syncs where syncs = 1 and last_sync < now() - interval '1 day';
  end if;
  if prev is null and (select count(*) from public.skill_syncs) >= 100 then
    raise exception 'too many sync clients';
  end if;
  insert into public.skill_syncs (client, platform, method, cadence)
  values (p_client, p_platform, left(p_method, 120), left(p_cadence, 60))
  on conflict (client) do update
    set platform = coalesce(excluded.platform, public.skill_syncs.platform),
        method = coalesce(excluded.method, public.skill_syncs.method),
        cadence = coalesce(excluded.cadence, public.skill_syncs.cadence),
        last_sync = now(),
        syncs = public.skill_syncs.syncs + 1;
  return prev;
end;
$$;

revoke all on function public.note_skill_sync(text, text, text, text) from public;
grant execute on function public.note_skill_sync(text, text, text, text) to anon, authenticated;
