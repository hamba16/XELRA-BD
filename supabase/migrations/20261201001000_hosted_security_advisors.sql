begin;
-- Keep catalog access explicit and prevent mutable caller search paths.
alter function audit.no_change() set search_path = '';
alter function audit.tables_without_rls() set search_path = 'pg_catalog';
create schema if not exists extensions;
alter extension btree_gist set schema extensions;
-- Supabase's provisioning event trigger is not an application RPC.
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
commit;
