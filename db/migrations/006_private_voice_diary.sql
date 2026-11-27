begin;

drop policy if exists voice_diary_public_read on storage.objects;
drop policy if exists "voice_diary_public_read 1ft5ze0_0" on storage.objects;
drop policy if exists voice_diary_owner_only on storage.objects;

create policy voice_diary_owner_only on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'voice-diary' or (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id <> 'voice-diary' or (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
