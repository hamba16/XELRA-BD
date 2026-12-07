begin;

insert into rbac.roles(code,name) values('platform_support','Platform Support')
on conflict(code) do update set name=excluded.name;

insert into rbac.role_perms(role_code,perm,scope) values
  ('platform_support','impersonation.start','all'),
  ('platform_support','impersonation.end','all'),
  ('platform_support','impersonation.status','all')
on conflict(role_code,perm) do update set scope=excluded.scope;

create table rbac.feature_switches(
  key text primary key,
  enabled boolean not null default false
);
alter table rbac.feature_switches enable row level security;
alter table rbac.feature_switches force row level security;
revoke all on rbac.feature_switches from public,anon,authenticated;

insert into rbac.feature_switches(key,enabled) values('view_as',false)
on conflict(key) do nothing;

create table rbac.impersonation_denied_roles(role_code text primary key references rbac.roles(code));
insert into rbac.impersonation_denied_roles(role_code) values
  ('platform_support'),('central_director'),('finance_manager'),('finance_officer')
on conflict(role_code) do nothing;

create table rbac.impersonation_denied_perms(
  perm text primary key
);
insert into rbac.impersonation_denied_perms(perm) values
  ('payroll.read'),('payroll.prepare'),('payroll.approve.hr'),('payroll.approve.department'),
  ('pay.read'),('finance.read'),('finance.manage'),('journal.post'),
  ('people.read'),('people.manage'),('hr.read'),('hr.manage')
on conflict(perm) do nothing;

alter table rbac.impersonation_denied_roles enable row level security;
alter table rbac.impersonation_denied_roles force row level security;
alter table rbac.impersonation_denied_perms enable row level security;
alter table rbac.impersonation_denied_perms force row level security;
revoke all on rbac.impersonation_denied_roles from public,anon,authenticated;
revoke all on rbac.impersonation_denied_perms from public,anon,authenticated;

create function rbac.guard_platform_support_assignment()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if rbac.real_actor_id() is not null then
    if tg_op in ('INSERT','UPDATE') and new.role_code='platform_support'
      then raise exception 'platform_support membership can be assigned only by the database operator'
        using errcode='42501'; end if;
    if tg_op='DELETE' and old.role_code='platform_support'
      then raise exception 'platform_support membership can be changed only by the database operator'
        using errcode='42501'; end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;

create trigger no_app_platform_support_assignment
before insert or update or delete on rbac.assignments
for each row execute function rbac.guard_platform_support_assignment();

create function rbac.guard_impersonation_grants()
returns trigger language plpgsql security definer set search_path='' as $$
declare perm text;
begin
  perm := case when tg_op='DELETE' then old.perm else new.perm end;
  if rbac.real_actor_id() is not null and perm like 'impersonation.%'
    then raise exception 'impersonation permissions cannot be granted by application users'
      using errcode='42501'; end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;

create trigger no_app_impersonation_grants
before insert or update or delete on rbac.grants
for each row execute function rbac.guard_impersonation_grants();

create function rbac.guard_impersonation_role_perms()
returns trigger language plpgsql security definer set search_path='' as $$
declare perm text; role_code text;
begin
  perm := case when tg_op='DELETE' then old.perm else new.perm end;
  role_code := case when tg_op='DELETE' then old.role_code else new.role_code end;
  if rbac.real_actor_id() is not null
    and perm like 'impersonation.%'
    and role_code <> 'platform_support'
    then raise exception 'impersonation permissions can belong only to platform_support'
      using errcode='42501'; end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;

create trigger no_app_impersonation_role_perms
before insert or update or delete on rbac.role_perms
for each row execute function rbac.guard_impersonation_role_perms();

create table rbac.impersonation_sessions(
  id uuid primary key default gen_random_uuid(),
  real_person uuid not null references org.people(id),
  target_person uuid not null references org.people(id),
  auth_session uuid not null,
  reason text not null check(length(reason)>=10),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  ended_at timestamptz,
  check(real_person<>target_person),
  check(expires_at<=started_at+interval '30 minutes')
);
alter table rbac.impersonation_sessions enable row level security;
alter table rbac.impersonation_sessions force row level security;
revoke all on rbac.impersonation_sessions from public,anon,authenticated;

create unique index impersonation_sessions_one_open
on rbac.impersonation_sessions(real_person,auth_session)
where ended_at is null;
create index impersonation_sessions_lookup
on rbac.impersonation_sessions(real_person,target_person,auth_session,expires_at)
where ended_at is null;

create or replace function rbac.real_actor_id() returns uuid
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
  select i.person_id into person
  from rbac.supabase_identities i
  where i.auth_user_id=auth_user;
  return person;
end $$;
revoke all on function rbac.real_actor_id() from public;
grant execute on function rbac.real_actor_id() to authenticated,anon;

create function rbac.claim_session_id() returns uuid
language plpgsql stable security definer set search_path='' as $$
declare claims jsonb; sid text;
begin
  claims := nullif(current_setting('request.jwt.claims',true),'')::jsonb;
  if claims is null or not (claims ? 'session_id') then return null; end if;
  sid := claims->>'session_id';
  if sid is null or sid !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    then return null; end if;
  begin
    return sid::uuid;
  exception when others then
    return null;
  end;
end $$;
revoke all on function rbac.claim_session_id() from public;
grant execute on function rbac.claim_session_id() to authenticated,anon;

create or replace function rbac.actor_id() returns uuid
language plpgsql stable security definer set search_path='' as $$
declare real_id uuid; sid uuid;
begin
  real_id := rbac.real_actor_id();
  sid := rbac.claim_session_id();
  if real_id is null or sid is null then return real_id; end if;
  return coalesce((
    select s.target_person
    from rbac.impersonation_sessions s
    where s.real_person=real_id
      and s.auth_session=sid
      and s.ended_at is null
      and s.expires_at>now()
    order by s.started_at desc
    limit 1
  ), real_id);
end $$;
revoke all on function rbac.actor_id() from public;
grant execute on function rbac.actor_id() to authenticated,anon;

create function rbac.require_not_impersonating() returns void
language plpgsql stable security definer set search_path='' as $$
begin
  if rbac.actor_id() is distinct from rbac.real_actor_id()
    then raise exception 'read-only while viewing as another user' using errcode='42501'; end if;
end $$;

create function rbac.block_while_impersonating()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform rbac.require_not_impersonating();
  return coalesce(new,old);
end $$;

create function rbac.begin_impersonation(p_target uuid,p_reason text,p_minutes int default 30)
returns uuid language plpgsql security definer set search_path='' as $$
declare real_id uuid; sid uuid; target record; session_expiry timestamptz; session_id uuid;
begin
  real_id := rbac.real_actor_id();
  sid := rbac.claim_session_id();
  if not exists(select 1 from rbac.feature_switches f where f.key='view_as' and f.enabled)
    then raise exception 'View as is disabled' using errcode='42501'; end if;
  if real_id is null then raise exception 'A valid XELRA profile is required' using errcode='42501'; end if;
  if sid is null then raise exception 'Missing or malformed Supabase session_id claim' using errcode='42501'; end if;
  if not rbac.person_can(real_id,'impersonation.start')
    then raise exception 'You are not allowed to start View as' using errcode='42501'; end if;

  update rbac.impersonation_sessions s set ended_at=now()
  where s.real_person=real_id and s.auth_session=sid
    and s.ended_at is null and s.expires_at<=now();

  if exists(select 1 from rbac.impersonation_sessions s
            where s.real_person=real_id and s.auth_session=sid
              and s.ended_at is null and s.expires_at>now())
    then raise exception 'End the current View as session before starting another' using errcode='42501'; end if;

  select p.id,p.full_name,p.status,p.principal,p.expires_at as person_expires
  into target from org.people p where p.id=p_target;
  if target.id is null then raise exception 'Target person does not exist' using errcode='42501'; end if;
  if target.status<> 'active' or (target.person_expires is not null and target.person_expires<=now())
    then raise exception 'Target person is not active' using errcode='42501'; end if;
  if p_target=real_id then raise exception 'Cannot view as your own profile' using errcode='42501'; end if;
  if length(btrim(coalesce(p_reason,'')))<10 then raise exception 'A reason of at least 10 characters is required' using errcode='42501'; end if;
  if exists(select 1 from rbac.impersonation_denied_roles d
            join rbac.assignments a on a.role_code=d.role_code
            where a.person_id=p_target and a.valid_from<=current_date
              and (a.valid_to is null or a.valid_to>=current_date))
    then raise exception 'This target role cannot be impersonated' using errcode='42501'; end if;
  if exists(select 1 from rbac.permissions(p_target) p
            join rbac.impersonation_denied_perms d on d.perm=p.perm
            where p.scope<> 'own')
    then raise exception 'This target has a denied sensitive permission' using errcode='42501'; end if;

  session_expiry := now()+make_interval(mins:=greatest(1,least(coalesce(p_minutes,30),30)));
  insert into rbac.impersonation_sessions(real_person,target_person,auth_session,reason,expires_at)
  values(real_id,p_target,sid,btrim(p_reason),session_expiry)
  returning id into session_id;
  perform audit.log('impersonation_started','person',p_target::text,
    jsonb_build_object('session_id',session_id,'target_person_id',p_target,'reason',btrim(p_reason),'expires_at',session_expiry));
  return session_id;
end $$;

create function rbac.end_impersonation() returns uuid
language plpgsql security definer set search_path='' as $$
declare real_id uuid; sid uuid; session_id uuid; target_id uuid;
begin
  real_id := rbac.real_actor_id();
  sid := rbac.claim_session_id();
  if real_id is null or sid is null
    then raise exception 'Missing or malformed Supabase session_id claim' using errcode='42501'; end if;
  select s.id,s.target_person into session_id,target_id
  from rbac.impersonation_sessions s
  where s.real_person=real_id and s.auth_session=sid
    and s.ended_at is null and s.expires_at>now()
  order by s.started_at desc limit 1;
  if session_id is null then raise exception 'No active View as session' using errcode='42501'; end if;
  update rbac.impersonation_sessions set ended_at=now() where id=session_id;
  perform audit.log('impersonation_ended','person',target_id::text,
    jsonb_build_object('session_id',session_id,'target_person_id',target_id));
  return session_id;
end $$;

create function rbac.impersonation_status() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare real_id uuid; sid uuid; s rbac.impersonation_sessions; target org.people;
begin
  real_id := rbac.real_actor_id();
  sid := rbac.claim_session_id();
  if real_id is not null and sid is not null then
    select * into s from rbac.impersonation_sessions
    where real_person=real_id and auth_session=sid
      and ended_at is null and expires_at>now()
    order by started_at desc limit 1;
  end if;
  if s.id is not null then
    select * into target from org.people where id=s.target_person;
  end if;
  return jsonb_build_object(
    'active',s.id is not null,
    'target_person_id',case when s.id is not null then s.target_person else null end,
    'target_name',case when s.id is not null then target.full_name else null end,
    'expires_at',s.expires_at,
    'seconds_remaining',case when s.id is not null then greatest(0,extract(epoch from s.expires_at-now())::bigint) else 0 end,
    'can_impersonate',real_id is not null and rbac.person_can(real_id,'impersonation.start')
  );
end $$;

create function rbac.impersonation_candidates() returns table(id uuid,full_name text,principal text)
language plpgsql stable security definer set search_path='' as $$
declare real_id uuid;
begin
  real_id := rbac.real_actor_id();
  if real_id is null or not rbac.person_can(real_id,'impersonation.start')
    then raise exception 'You are not allowed to view as another person' using errcode='42501'; end if;
  return query
  select p.id,p.full_name,p.principal
  from org.people p
  where p.status='active' and (p.expires_at is null or p.expires_at>now())
    and p.id<>real_id
    and not exists(select 1 from rbac.impersonation_denied_roles d
                   join rbac.assignments a on a.role_code=d.role_code
                   where a.person_id=p.id and a.valid_from<=current_date
                     and (a.valid_to is null or a.valid_to>=current_date))
    and not exists(select 1 from rbac.permissions(p.id) q
                   join rbac.impersonation_denied_perms d on d.perm=q.perm
                   where q.scope<> 'own')
  order by p.full_name;
end $$;

create or replace function audit.log(p_action text,p_entity text default null,p_entity_id text default null,p_detail jsonb default '{}')
returns bigint language plpgsql security definer set search_path='' as $$
declare prev text; t timestamptz:=clock_timestamp(); h text; s bigint;
begin
  perform pg_advisory_xact_lock(7001);
  select e.hash into prev from audit.events e order by e.seq desc limit 1;
  prev:=coalesce(prev,'genesis');
  h:=audit.stamp(prev,t,rbac.real_actor_id(),p_action,p_entity,p_entity_id,p_detail);
  insert into audit.events(at,actor,action,entity,entity_id,detail,prev_hash,hash)
  values(t,rbac.real_actor_id(),p_action,p_entity,p_entity_id,p_detail,prev,h)
  returning seq into s;
  return s;
end $$;

create function api.begin_impersonation(p_target uuid,p_reason text,p_minutes int default 30)
returns uuid language sql stable security invoker set search_path='' as $$
  select rbac.begin_impersonation(p_target,p_reason,p_minutes)
$$;
create function api.end_impersonation()
returns uuid language sql stable security invoker set search_path='' as $$
  select rbac.end_impersonation()
$$;
create function api.impersonation_status()
returns jsonb language sql stable security invoker set search_path='' as $$
  select rbac.impersonation_status()
$$;
create function api.impersonation_candidates()
returns table(id uuid,full_name text,principal text)
language sql stable security invoker set search_path='' as $$
  select id,full_name,principal from rbac.impersonation_candidates()
$$;

revoke all on function rbac.begin_impersonation(uuid,text,int),rbac.end_impersonation(),
 rbac.impersonation_status(),rbac.impersonation_candidates(),
 api.begin_impersonation(uuid,text,int),api.end_impersonation(),
 api.impersonation_status(),api.impersonation_candidates()
 from public,anon;
grant execute on function rbac.begin_impersonation(uuid,text,int),rbac.end_impersonation(),
 rbac.impersonation_status(),rbac.impersonation_candidates(),
 api.begin_impersonation(uuid,text,int),api.end_impersonation(),
 api.impersonation_status(),api.impersonation_candidates()
 to authenticated;

create or replace function work.profile() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
   'id',p.id,'name',p.full_name,'principal',p.principal,
   'real_person_id',rbac.real_actor_id(),
   'permissions',(select coalesce(jsonb_agg(distinct perm),'[]') from rbac.permissions(p.id)),
   'divisions',(select coalesce(jsonb_agg(distinct a.division),'[]') from rbac.assignments a where a.person_id=p.id and a.valid_from<=current_date and (a.valid_to is null or a.valid_to>=current_date)),
   'impersonation',(select rbac.impersonation_status()),
   'can_impersonate',rbac.person_can(rbac.real_actor_id(),'impersonation.start')
 )
 from org.people p where p.id=rbac.actor_id() and rbac.active(p.id);
$$;

create or replace function work.read_notification(p_id bigint) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  perform rbac.require_not_impersonating();
  if not rbac.active(rbac.actor_id()) then raise exception 'Your profile is not active.'; end if;
  update notifications.outbox set read_at=coalesce(read_at,now()) where id=p_id and person_id=rbac.actor_id();
  return found;
end $$;

do $$
declare r record; trigger_name text:='view_as_write_guard';
begin
  for r in
    select n.nspname,c.relname,c.oid
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where c.relkind='r'
      and c.relforcerowsecurity
      and n.nspname in ('org','rbac','hr','fin','approvals','audit','docs','payroll','work','notifications','private')
      and not (n.nspname='rbac' and c.relname='impersonation_sessions')
      and not (n.nspname='audit' and c.relname='events')
  loop
    if not exists(
      select 1 from pg_trigger t
      where t.tgrelid=r.oid and not t.tgisinternal and t.tgname=trigger_name
    ) then
      execute format(
        'create trigger %I before insert or update or delete or truncate on %I.%I for each statement execute function rbac.block_while_impersonating()',
        trigger_name,r.nspname,r.relname
      );
    end if;
  end loop;
end $$;

commit;
