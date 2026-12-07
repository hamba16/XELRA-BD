-- Bind each native Supabase Auth user to exactly one existing XELRA person.
-- Mappings are written only by an authorized database administrator.
create table rbac.supabase_identities (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  person_id uuid not null unique references org.people(id),
  created_at timestamptz not null default now()
);
alter table rbac.supabase_identities enable row level security;
alter table rbac.supabase_identities force row level security;
revoke all on rbac.supabase_identities from public, anon, authenticated;

create or replace function rbac.actor_id() returns uuid
language plpgsql stable security definer set search_path='' as $$
declare claims jsonb; person uuid; claim_issuer text; auth_user uuid;
begin
  claims := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
  claim_issuer := claims->>'iss';

  if claims is null then
    return auth.uid();
  end if;

  if claim_issuer is null
     or (claim_issuer !~ '^https://[a-z0-9][a-z0-9-]*\.supabase\.co/auth/v1$'
         and claim_issuer !~ '^http://(127\.0\.0\.1|localhost):54321/auth/v1$') then
    return null;
  end if;

  auth_user := auth.uid();
  if auth_user is null then return null; end if;
  select i.person_id into person from rbac.supabase_identities i
    where i.auth_user_id = auth_user;
  return person;
end $$;
revoke all on function rbac.actor_id() from public;
grant execute on function rbac.actor_id() to authenticated, anon;
