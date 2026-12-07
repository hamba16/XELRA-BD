-- Read-only invariants also run after a disposable restore.
do $$ declare result record; begin
 if exists(select 1 from audit.tables_without_rls()) then raise exception 'Application table missing RLS'; end if;
 select * into result from audit.verify();
 if not result.ok then raise exception 'Audit chain fails at event %',result.first_bad_seq; end if;
 if has_function_privilege('anon','api.profile()','execute') or has_function_privilege('authenticated','api.claim_notifications()','execute')
 or has_function_privilege('authenticated','rbac.grant_perm(uuid,text,text,text,uuid,timestamptz)','execute')
 or has_function_privilege('authenticated','audit.log(text,text,text,jsonb)','execute') then raise exception 'Privileged function exposed'; end if;
end $$;

do $$ declare r record; begin
 for r in
  select n.nspname,c.relname
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where c.relkind='r' and c.relforcerowsecurity
    and n.nspname in ('org','rbac','hr','fin','approvals','audit','docs','payroll','work','notifications','private')
    and not (n.nspname='rbac' and c.relname='impersonation_sessions')
    and not (n.nspname='audit' and c.relname='events')
 loop
  if not exists(select 1 from pg_trigger t where t.tgrelid=(format('%I.%I',r.nspname,r.relname)::regclass) and not t.tgisinternal and t.tgname='view_as_write_guard')
    then raise exception 'Forced-RLS table %.% missing View as write guard',r.nspname,r.relname; end if;
 end loop;
end $$;
