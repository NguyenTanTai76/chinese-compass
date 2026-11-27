begin;

create or replace function public.save_resource_draft(resource_id_arg uuid, draft jsonb, target_type_arg text, target_key_arg text)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  row_draft public.external_resources := jsonb_populate_record(null::public.external_resources, draft);
  saved_id uuid;
begin
  if resource_id_arg is null then
    insert into public.external_resources (
      provider, type, url, title, attribution, license_terms, lang, skill, level, topic_tags, duration_seconds, start_seconds, end_seconds
    ) values (
      row_draft.provider, row_draft.type, row_draft.url, row_draft.title, row_draft.attribution, row_draft.license_terms,
      row_draft.lang, row_draft.skill, row_draft.level, row_draft.topic_tags, row_draft.duration_seconds, row_draft.start_seconds, row_draft.end_seconds
    ) returning id into saved_id;
  else
    update public.external_resources set
      provider = row_draft.provider, type = row_draft.type, url = row_draft.url, title = row_draft.title,
      attribution = row_draft.attribution, license_terms = row_draft.license_terms, lang = row_draft.lang,
      skill = row_draft.skill, level = row_draft.level, topic_tags = row_draft.topic_tags,
      duration_seconds = row_draft.duration_seconds, start_seconds = row_draft.start_seconds, end_seconds = row_draft.end_seconds,
      status = 'pending', verified_at = null, checked_at = null, embeddable = false, published = false
      where id = resource_id_arg returning id into strict saved_id;
  end if;
  insert into public.resource_links(resource_id, target_type, target_key) values (saved_id, target_type_arg, target_key_arg) on conflict do nothing;
  return saved_id;
end;
$$;
revoke execute on function public.save_resource_draft(uuid, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.save_resource_draft(uuid, jsonb, text, text) to service_role;

create or replace function public.community_ranking(start_ms bigint)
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

create or replace function public.join_community(owner uuid, display_name text)
returns void language sql security invoker set search_path = '' as $$
  insert into public.leaderboard_members(user_id, alias) values (owner, display_name)
    on conflict(user_id) do update set alias = excluded.alias;
$$;
revoke execute on function public.join_community(uuid, text) from public, anon, authenticated;
grant execute on function public.join_community(uuid, text) to service_role;

notify pgrst, 'reload schema';

commit;
