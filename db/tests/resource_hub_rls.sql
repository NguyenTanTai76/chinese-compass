begin;
set local role anon;
do $$
begin
  if (select count(*) from public.external_resources) < 9 then
    raise exception 'The bundled resources should be visible';
  end if;
  begin
    perform public.save_resource_draft(null, '{}'::jsonb, 'word', 'test');
    raise exception 'Anonymous callers must not write drafts';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform id from public.resource_suggestions;
    raise exception 'Anonymous callers must not read proposals';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

reset role;
set local role service_role;
insert into public.external_resources (provider, type, title, url, license_terms, attribution)
  values ('mdbg', 'reference', 'Draft', 'https://www.mdbg.net/chinese/dictionary?wdqb=draft', 'terms', 'MDBG');
insert into public.resource_links (resource_id, target_type, target_key)
  select id, 'word', 'draft' from public.external_resources where title = 'Draft';
select public.save_resource_draft(
  null, '{"provider":"mdbg","type":"reference","title":"RPC draft","url":"https://www.mdbg.net/chinese/dictionary?wdqb=test","license_terms":"terms","attribution":"MDBG","lang":"zh","skill":"vocabulary","topic_tags":[]}',
  'word', 'rpc-draft'
);
update public.external_resources set status = 'unavailable' where provider = 'youtube';

reset role;
set local role authenticated;
do $$
begin
  if (select count(*) from public.external_resources where title in ('Draft', 'RPC draft')) <> 0
    or (select count(*) from public.resource_links where target_key in ('draft', 'rpc-draft')) <> 0 then
    raise exception 'Unpublished resources and targets must remain private';
  end if;
  if exists (select 1 from public.external_resources where provider = 'youtube') then
    raise exception 'Unavailable resources must be hidden';
  end if;
end;
$$;

rollback;
