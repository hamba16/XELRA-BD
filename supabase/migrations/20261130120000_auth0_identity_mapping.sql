-- Auth0 subjects are text. Keep all existing person UUIDs and foreign keys.
-- Only a database administrator may bind a verified issuer/audience/subject.
create table rbac.external_identities (
  issuer text not null check (issuer ~ '^https://[^/]+/$'),
  audience text not null check (length(audience) between 1 and 255),
  subject text not null check (length(subject) between 1 and 255),
  person_id uuid not null references org.people(id),
  created_at timestamptz not null default now(),
  primary key (issuer, audience, subject)
);
create index external_identities_person_idx on rbac.external_identities(person_id);
alter table rbac.external_identities enable row level security;
alter table rbac.external_identities force row level security;
revoke all on rbac.external_identities from public, anon, authenticated;

create function rbac.actor_id() returns uuid language plpgsql stable security definer set search_path='' as $$
declare claims jsonb; person uuid; claim_issuer text;
begin
  claims := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
  claim_issuer := claims->>'iss';
  -- Preserve native Supabase sessions during cutover. The gateway verifies
  -- the issuer/signature; SQL-only test harnesses supply the legacy sub GUC.
  if claim_issuer is null or claim_issuer ~ '^https://[a-z0-9]+\.supabase\.co/auth/v1$' then
    return auth.uid();
  end if;
  select i.person_id into person from rbac.external_identities i
    where i.issuer = claim_issuer and i.subject = claims->>'sub'
      and (claims->'aud') @> to_jsonb(i.audience);
  return person;
end $$;
revoke all on function rbac.actor_id() from public;
grant execute on function rbac.actor_id() to authenticated, anon;

-- Rebind only XELRA-owned expressions, retaining bodies, grants, owners,
-- security modes and policy roles. Never replace Supabase's auth.uid().
do $$
declare item record; definition text; schemas text[] := array['org','rbac','work','docs','hr','fin','payroll','approvals','audit','api','ops','notifications','private'];
begin
  for item in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname=any(schemas) and p.prokind='f'
      and p.oid <> 'rbac.actor_id()'::regprocedure
  loop
    definition := pg_get_functiondef(item.oid);
    if position('auth.uid()' in definition)>0 then
      execute replace(definition,'auth.uid()','rbac.actor_id()');
    end if;
  end loop;
  for item in select n.nspname,c.relname,pg_get_viewdef(c.oid,true) as definition
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname=any(schemas) and c.relkind='v'
  loop
    if position('auth.uid()' in item.definition)>0 then
      execute format('create or replace view %I.%I as %s',item.nspname,item.relname,
        replace(item.definition,'auth.uid()','rbac.actor_id()'));
    end if;
  end loop;
  for item in select schemaname,tablename,policyname,qual,with_check from pg_policies
    where schemaname=any(schemas) or (schemaname='storage' and policyname like 'xelra_profile_images_%')
  loop
    if position('auth.uid()' in coalesce(item.qual,''))>0 then
      execute format('alter policy %I on %I.%I using (%s)',item.policyname,item.schemaname,item.tablename,
        replace(item.qual,'auth.uid()','rbac.actor_id()'));
    end if;
    if position('auth.uid()' in coalesce(item.with_check,''))>0 then
      execute format('alter policy %I on %I.%I with check (%s)',item.policyname,item.schemaname,item.tablename,
        replace(item.with_check,'auth.uid()','rbac.actor_id()'));
    end if;
  end loop;
  for item in select n.nspname,c.relname,a.attname,pg_get_expr(d.adbin,d.adrelid) as definition
    from pg_attrdef d join pg_attribute a on a.attrelid=d.adrelid and a.attnum=d.adnum
    join pg_class c on c.oid=d.adrelid join pg_namespace n on n.oid=c.relnamespace
    where n.nspname=any(schemas)
  loop
    if position('auth.uid()' in item.definition)>0 then
      execute format('alter table %I.%I alter column %I set default %s',item.nspname,item.relname,item.attname,
        replace(item.definition,'auth.uid()','rbac.actor_id()'));
    end if;
  end loop;
end $$;
