create table public.external_resources (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('youtube', 'bilibili', 'youglish', 'forvo', 'hanzii', 'mdbg', 'tatoeba', 'allset')),
  type text not null check (type in ('video', 'reference')),
  title text not null check (length(title) between 1 and 200),
  url text not null unique check (length(url) <= 2048 and url like 'https://%'),
  lang text not null default 'zh',
  level smallint check (level between 1 and 9),
  skill text not null default '',
  topic_tags text[] not null default '{}',
  duration_seconds integer check (duration_seconds between 1 and 600),
  start_seconds integer check (start_seconds >= 0),
  end_seconds integer check (end_seconds > coalesce(start_seconds, 0) and end_seconds <= duration_seconds),
  embeddable boolean not null default false,
  license_terms text not null,
  attribution text not null,
  verified_at timestamptz,
  checked_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'active', 'unavailable', 'unconfirmed')),
  published boolean not null default false,
  check (type <> 'video' or (provider in ('youtube', 'bilibili') and duration_seconds is not null)),
  check (not published or verified_at is not null)
);

create table public.resource_links (
  resource_id uuid not null references public.external_resources(id) on delete cascade,
  target_type text not null check (target_type in ('word', 'sound', 'grammar', 'topic')),
  target_key text not null check (length(target_key) between 1 and 100),
  primary key (resource_id, target_type, target_key)
);

create index resource_links_target_idx on public.resource_links (target_type, target_key);
create index external_resources_check_idx on public.external_resources (checked_at nulls first, id) where published;
alter table public.external_resources enable row level security;
alter table public.resource_links enable row level security;
revoke all on public.external_resources, public.resource_links from public, anon, authenticated;
grant select on public.external_resources, public.resource_links to anon, authenticated;
grant all on public.external_resources, public.resource_links to service_role;

create policy "Read available published resources" on public.external_resources for select to anon, authenticated
  using (published and status = 'active');
create policy "Read published resource targets" on public.resource_links for select to anon, authenticated
  using (exists (select 1 from public.external_resources where id = resource_id and published and status = 'active'));

create function public.save_resource_draft(resource_id_arg uuid, draft jsonb, target_type_arg text, target_key_arg text)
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

-- Seed URLs checked against provider pages or official video metadata.
insert into public.external_resources (id, provider, type, title, url, lang, level, skill, topic_tags, duration_seconds, start_seconds, end_seconds, embeddable, license_terms, attribution, verified_at, checked_at, status, published) values
  ('e4de7d99-8681-5473-aa06-74c65fe52266', 'mdbg', 'reference', '你好 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E4%BD%A0%E5%A5%BD', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T07:58:54.093250+00:00', '2026-11-27T07:58:54.093250+00:00', 'active', true),
  ('4071d63b-2e45-50d4-ad44-08b069d67375', 'mdbg', 'reference', '谢谢 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E8%B0%A2%E8%B0%A2', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T07:58:54.093250+00:00', '2026-11-27T07:58:54.093250+00:00', 'active', true),
  ('5237f512-816b-569f-9a2f-2e4e7b6e791d', 'mdbg', 'reference', '学习 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E5%AD%A6%E4%B9%A0', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T07:58:54.093250+00:00', '2026-11-27T07:58:54.093250+00:00', 'active', true),
  ('62500b15-69e5-5d44-970b-1a259e48757f', 'mdbg', 'reference', '学校 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E5%AD%A6%E6%A0%A1', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T07:58:54.093250+00:00', '2026-11-27T07:58:54.093250+00:00', 'active', true),
  ('e3c38d59-8820-53b2-a4b7-c50560b78dfd', 'mdbg', 'reference', '朋友 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E6%9C%8B%E5%8F%8B', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T07:58:54.093250+00:00', '2026-11-27T07:58:54.093250+00:00', 'active', true),
  ('c797807e-acfe-50aa-b594-f8ec30e41ba6', 'youglish', 'reference', '你好 - YouGlish', 'https://youglish.com/pronounce/%E4%BD%A0%E5%A5%BD/chinese', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://youglish.com/terms', 'YouGlish', '2026-11-27T07:58:54.093250+00:00', '2026-11-27T07:58:54.093250+00:00', 'active', true),
  ('aa2614bb-fe39-5e0d-b757-47f2b004d801', 'forvo', 'reference', '你好 - Forvo', 'https://forvo.com/word/%E4%BD%A0%E5%A5%BD/#zh', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://forvo.com/terms-and-conditions/', 'Forvo', '2026-11-27T07:58:54.093250+00:00', '2026-11-27T07:58:54.093250+00:00', 'active', true),
  ('c9d12f19-5f6c-5452-a4fe-7cf3c165a3c7', 'youtube', 'video', 'An Introduction to Tones', 'https://www.youtube.com/watch?v=PgHelJXrBzM', 'en', 1, 'pronunciation', array['tones']::text[], 236, null, null, true, 'https://www.youtube.com/t/terms', 'Yoyo Chinese', '2026-11-27T07:58:54.093250+00:00', '2026-11-27T07:58:54.093250+00:00', 'active', true),
  ('e3871b6f-3108-5560-86f1-2d9900936854', 'bilibili', 'video', '普通话四声调教学', 'https://www.bilibili.com/video/BV1sJ411D7Xw/', 'zh', 1, 'pronunciation', array['tones']::text[], 289, null, null, false, 'https://www.bilibili.com/blackboard/protocal/licence.html', '吴迪普通话培训', '2026-11-27T07:58:54.093250+00:00', '2026-11-27T07:58:54.093250+00:00', 'active', true);
insert into public.resource_links (resource_id, target_type, target_key) values
  ('e4de7d99-8681-5473-aa06-74c65fe52266', 'word', '你好'),
  ('4071d63b-2e45-50d4-ad44-08b069d67375', 'word', '谢谢'),
  ('5237f512-816b-569f-9a2f-2e4e7b6e791d', 'word', '学习'),
  ('62500b15-69e5-5d44-970b-1a259e48757f', 'word', '学校'),
  ('e3c38d59-8820-53b2-a4b7-c50560b78dfd', 'word', '朋友'),
  ('c797807e-acfe-50aa-b594-f8ec30e41ba6', 'word', '你好'),
  ('aa2614bb-fe39-5e0d-b757-47f2b004d801', 'word', '你好'),
  ('c9d12f19-5f6c-5452-a4fe-7cf3c165a3c7', 'sound', 'tones'),
  ('c9d12f19-5f6c-5452-a4fe-7cf3c165a3c7', 'grammar', 'pinyin-tones'),
  ('c9d12f19-5f6c-5452-a4fe-7cf3c165a3c7', 'topic', 'pronunciation'),
  ('e3871b6f-3108-5560-86f1-2d9900936854', 'sound', 'tones'),
  ('e3871b6f-3108-5560-86f1-2d9900936854', 'grammar', 'pinyin-tones'),
  ('e3871b6f-3108-5560-86f1-2d9900936854', 'topic', 'pronunciation');

create table public.resource_suggestions (
  id uuid primary key default gen_random_uuid(),
  submitter_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('youtube', 'bilibili')),
  url text not null check (length(url) <= 2048),
  note text not null check (length(note) between 1 and 300),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (submitter_id, url)
);
alter table public.resource_suggestions enable row level security;
revoke all on public.resource_suggestions from public, anon, authenticated;
grant all on public.resource_suggestions to service_role;
create index resource_suggestions_unreviewed_idx on public.resource_suggestions (created_at) where reviewed_at is null;

insert into public.external_resources (id, provider, type, title, url, lang, level, skill, topic_tags, duration_seconds, start_seconds, end_seconds, embeddable, license_terms, attribution, verified_at, checked_at, status, published) values
  ('20706c5a-6e80-55f4-ad48-d460a02e7cf3', 'mdbg', 'reference', '不客气 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E4%B8%8D%E5%AE%A2%E6%B0%94', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T08:12:52.171Z', '2026-11-27T08:12:52.171Z', 'active', true),
  ('4ec2c8a0-c4b6-5d8c-bd73-83865d8e2ace', 'mdbg', 'reference', '对不起 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E5%AF%B9%E4%B8%8D%E8%B5%B7', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T08:12:58.084Z', '2026-11-27T08:12:58.084Z', 'active', true),
  ('7ac7e22d-ca71-518f-8278-be2c9948a54e', 'mdbg', 'reference', '没关系 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E6%B2%A1%E5%85%B3%E7%B3%BB', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T08:13:03.926Z', '2026-11-27T08:13:03.926Z', 'active', true),
  ('eba9fdcf-d1a7-5d63-94d6-a24a8475099c', 'mdbg', 'reference', '再见 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E5%86%8D%E8%A7%81', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T08:13:09.972Z', '2026-11-27T08:13:09.972Z', 'active', true),
  ('68f7a2c8-049d-5685-be77-d58d5906444c', 'mdbg', 'reference', '是 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E6%98%AF', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T08:13:15.798Z', '2026-11-27T08:13:15.798Z', 'active', true),
  ('cd1404e2-b5ae-5168-959b-3d599b224216', 'mdbg', 'reference', '不 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E4%B8%8D', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T08:13:21.644Z', '2026-11-27T08:13:21.644Z', 'active', true),
  ('fdfda376-48fa-5929-8f26-2979c5254ab6', 'mdbg', 'reference', '有 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E6%9C%89', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T08:13:27.511Z', '2026-11-27T08:13:27.511Z', 'active', true),
  ('f4944349-9acb-546c-899c-2e08fbf1a67d', 'mdbg', 'reference', '没有 - MDBG', 'https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb=%E6%B2%A1%E6%9C%89', 'zh', 1, 'vocabulary', array[]::text[], null, null, null, false, 'https://www.mdbg.net/chinese/dictionary?page=about', 'MDBG / CC-CEDICT', '2026-11-27T08:13:33.360Z', '2026-11-27T08:13:33.360Z', 'active', true),
  ('5bae2db1-bee1-54b7-b0cd-7acbfcef7a2d', 'youtube', 'video', 'Basic Chinese Greetings', 'https://www.youtube.com/watch?v=2ZA6M9EsSlM', 'en', 1, 'speaking', array['greetings']::text[], 61, null, null, true, 'https://www.youtube.com/t/terms', 'Yoyo Chinese', '2026-11-27T08:14:52.342363+00:00', '2026-11-27T08:14:52.342363+00:00', 'active', true),
  ('65346345-de84-5bde-a903-151b3d76d2d5', 'youtube', 'video', 'How to Say Hello (Ni Hao) in Chinese!', 'https://www.youtube.com/watch?v=wahr7gxE7Mo', 'en', 1, 'speaking', array['greetings']::text[], 186, null, null, true, 'https://www.youtube.com/t/terms', 'GoEast Mandarin', '2026-11-27T08:14:52.342363+00:00', '2026-11-27T08:14:52.342363+00:00', 'active', true);
insert into public.resource_links (resource_id, target_type, target_key) values
  ('20706c5a-6e80-55f4-ad48-d460a02e7cf3', 'word', '不客气'),
  ('4ec2c8a0-c4b6-5d8c-bd73-83865d8e2ace', 'word', '对不起'),
  ('7ac7e22d-ca71-518f-8278-be2c9948a54e', 'word', '没关系'),
  ('eba9fdcf-d1a7-5d63-94d6-a24a8475099c', 'word', '再见'),
  ('68f7a2c8-049d-5685-be77-d58d5906444c', 'word', '是'),
  ('cd1404e2-b5ae-5168-959b-3d599b224216', 'word', '不'),
  ('fdfda376-48fa-5929-8f26-2979c5254ab6', 'word', '有'),
  ('f4944349-9acb-546c-899c-2e08fbf1a67d', 'word', '没有'),
  ('5bae2db1-bee1-54b7-b0cd-7acbfcef7a2d', 'grammar', 'greetings'),
  ('5bae2db1-bee1-54b7-b0cd-7acbfcef7a2d', 'topic', 'greetings'),
  ('5bae2db1-bee1-54b7-b0cd-7acbfcef7a2d', 'word', '你好'),
  ('65346345-de84-5bde-a903-151b3d76d2d5', 'grammar', 'greetings'),
  ('65346345-de84-5bde-a903-151b3d76d2d5', 'topic', 'greetings'),
  ('65346345-de84-5bde-a903-151b3d76d2d5', 'word', '你好');
