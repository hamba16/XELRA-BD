-- Disposable local/restore validation only; all object metadata rolls back.
begin;
-- The Storage service normally enables this for its DELETE statements. These
-- rollback-only metadata fixtures have no object bytes; RLS stays enabled.
set local storage.allow_delete_query = 'true';

do $$
declare
  bucket record;
  policy_count integer;
  fixture_owner uuid := gen_random_uuid();
  fixture_peer uuid := gen_random_uuid();
  changed integer;
  denied boolean;
  identity_expression text := '%auth.uid%';
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    return;
  end if;

  if exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='rbac' and p.proname='actor_id') then
    identity_expression := '%rbac.actor_id%';
  end if;

  select * into bucket from storage.buckets where id = 'xelra-profile-images';
  if bucket.id is null or bucket.public or bucket.file_size_limit <> 262144
    or bucket.allowed_mime_types <> array['image/jpeg'] then
    raise exception 'Profile image bucket is missing its private size and type restrictions.';
  end if;

  select count(*) into policy_count
  from pg_policy policy
  join pg_class relation on relation.oid = policy.polrelid
  join pg_namespace namespace on namespace.oid = relation.relnamespace
  where namespace.nspname = 'storage'
    and relation.relname = 'objects'
    and policy.polname in (
      'xelra_profile_images_select_own',
      'xelra_profile_images_insert_own',
      'xelra_profile_images_update_own',
      'xelra_profile_images_delete_own'
    )
    and policy.polroles = array['authenticated'::regrole::oid]
    and relation.relrowsecurity
    and coalesce(pg_get_expr(policy.polqual, policy.polrelid), '') ||
      coalesce(pg_get_expr(policy.polwithcheck, policy.polrelid), '') like '%xelra-profile-images%'
    and coalesce(pg_get_expr(policy.polqual, policy.polrelid), '') ||
      coalesce(pg_get_expr(policy.polwithcheck, policy.polrelid), '') like identity_expression;
  if policy_count <> 4 then
    raise exception 'Profile image policies do not enforce a signed-in owner scope.';
  end if;

  insert into storage.objects(bucket_id, name)
    values ('xelra-profile-images', fixture_peer::text || '/avatar.jpg');
  perform set_config('request.jwt.claim.sub', fixture_owner::text, true);
  set local role authenticated;
  insert into storage.objects(bucket_id, name)
    values ('xelra-profile-images', fixture_owner::text || '/avatar.jpg');
  if not exists (select 1 from storage.objects where bucket_id = 'xelra-profile-images'
    and name = fixture_owner::text || '/avatar.jpg') then
    raise exception 'Owner cannot read their profile image.';
  end if;
  if exists (select 1 from storage.objects where bucket_id = 'xelra-profile-images'
    and name = fixture_peer::text || '/avatar.jpg') then
    raise exception 'Owner can read another profile image.';
  end if;

  update storage.objects set metadata = '{"fixture":true}'
    where bucket_id = 'xelra-profile-images' and name = fixture_owner::text || '/avatar.jpg';
  get diagnostics changed = row_count;
  if changed <> 1 then raise exception 'Owner cannot update their profile image.'; end if;
  update storage.objects set metadata = '{"fixture":true}'
    where bucket_id = 'xelra-profile-images' and name = fixture_peer::text || '/avatar.jpg';
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'Owner can update another profile image.'; end if;

  denied := false;
  begin
    insert into storage.objects(bucket_id, name)
      values ('xelra-profile-images', gen_random_uuid()::text || '/avatar.jpg');
  exception when insufficient_privilege then denied := true;
  end;
  if not denied then raise exception 'Owner can insert another profile image.'; end if;
  denied := false;
  begin
    update storage.objects set name = gen_random_uuid()::text || '/avatar.jpg'
      where bucket_id = 'xelra-profile-images' and name = fixture_owner::text || '/avatar.jpg';
  exception when insufficient_privilege then denied := true;
  end;
  if not denied then raise exception 'Owner can reassign their profile image.'; end if;

  delete from storage.objects where bucket_id = 'xelra-profile-images'
    and name = fixture_peer::text || '/avatar.jpg';
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'Owner can delete another profile image.'; end if;
  delete from storage.objects where bucket_id = 'xelra-profile-images'
    and name = fixture_owner::text || '/avatar.jpg';
  get diagnostics changed = row_count;
  if changed <> 1 then raise exception 'Owner cannot delete their profile image.'; end if;

  reset role;
  perform set_config('request.jwt.claim.sub', '', true);
  set local role anon;
  if exists (select 1 from storage.objects where bucket_id = 'xelra-profile-images'
    and name = fixture_peer::text || '/avatar.jpg') then
    raise exception 'Anonymous access can read a profile image.';
  end if;
  denied := false;
  begin
    insert into storage.objects(bucket_id, name)
      values ('xelra-profile-images', gen_random_uuid()::text || '/avatar.jpg');
  exception when insufficient_privilege then denied := true;
  end;
  if not denied then raise exception 'Anonymous access can insert a profile image.'; end if;
  reset role;
end
$$;

rollback;
