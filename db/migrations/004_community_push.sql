begin;
create table public.leaderboard_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  alias text not null check (char_length(alias) between 2 and 32),
  joined_at timestamptz not null default now()
);
create table public.study_push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 2048),
  keys jsonb not null,
  reminder_time text not null check (reminder_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  next_send_at timestamptz not null
);
create index study_push_due_idx on public.study_push_devices(next_send_at, id);
create index study_push_owner_idx on public.study_push_devices(user_id);
alter table public.leaderboard_members enable row level security;
alter table public.study_push_devices enable row level security;
revoke all on public.leaderboard_members, public.study_push_devices from public, anon, authenticated;
grant select, insert, update, delete on public.leaderboard_members, public.study_push_devices to service_role;
grant select on public."ProgressEvent" to service_role;

create function public.community_ranking(start_ms bigint)
returns table(user_id uuid, alias text, xp bigint)
language sql security invoker stable set search_path = '' as $$
  select m.user_id, m.alias, coalesce(sum(
    case when jsonb_typeof(p.event->'xp') = 'number'
      then greatest(0, least(100000, trunc((p.event->>'xp')::numeric)))::bigint else 0 end
  ), 0)::bigint as xp
  from public.leaderboard_members m
  left join public."ProgressEvent" p on p.user_id = m.user_id
    and p.event->>'kind' in ('xp', 'session')
    and case when jsonb_typeof(p.event->'at') = 'number'
      then (p.event->>'at')::numeric >= greatest(start_ms, extract(epoch from m.joined_at) * 1000)
        and (p.event->>'at')::numeric <= extract(epoch from now()) * 1000
      else false end
  group by m.user_id, m.alias
  order by xp desc, m.alias, m.user_id
  limit 20
$$;
revoke execute on function public.community_ranking(bigint) from public, anon, authenticated;
grant execute on function public.community_ranking(bigint) to service_role;

create function public.join_community(owner uuid, display_name text)
returns void language sql security invoker set search_path = '' as $$
  insert into public.leaderboard_members(user_id, alias) values (owner, display_name)
    on conflict(user_id) do update set alias = excluded.alias;
$$;
revoke execute on function public.join_community(uuid, text) from public, anon, authenticated;
grant execute on function public.join_community(uuid, text) to service_role;
commit;
