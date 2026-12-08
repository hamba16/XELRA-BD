-- One legal entity and three equally active operating regions. No statutory
-- rates, registrations, real people or provider credentials are seeded here.
begin;

create table org.entity (
  id text primary key check (id='dreniak-limited'),
  name text not null check (name='Dreniak Limited')
);
insert into org.entity values ('dreniak-limited','Dreniak Limited');

create table org.country (
  code text primary key check (code in ('UG','KE','GB')),
  entity_id text not null default 'dreniak-limited' references org.entity,
  name text not null,
  default_currency text not null check (default_currency in ('UGX','KES','GBP')),
  time_zone text not null,
  status text not null default 'active' check (status='active'),
  registrations jsonb not null default '{}'::jsonb,
  version integer not null default 1 check (version>0)
);
insert into org.country(code,name,default_currency,time_zone) values
  ('UG','Uganda','UGX','Africa/Kampala'),
  ('KE','Kenya','KES','Africa/Nairobi'),
  ('GB','United Kingdom','GBP','Europe/London');

create table org.country_primitives (
  country_code text not null references org.country,
  code text not null check (code in ('vat','paye','social_security','withholding','holidays',
    'bank_formats','mobile_money','currencies','einvoicing','data_protection')),
  enabled boolean not null default true,
  configuration jsonb not null default '{}'::jsonb
    check (jsonb_typeof(configuration)='object' and octet_length(configuration::text)<=16384),
  source_url text,
  source_date date,
  verified_at timestamptz,
  verified_by uuid references org.people,
  accepted_at timestamptz,
  accepted_by uuid references org.people,
  version integer not null default 1 check (version>0),
  primary key(country_code,code),
  check ((source_url is null)=(source_date is null)),
  check ((verified_at is null)=(verified_by is null)),
  check ((accepted_at is null)=(accepted_by is null)),
  check (accepted_at is null or verified_at is not null)
);
insert into org.country_primitives(country_code,code)
select c.code,p.code from org.country c cross join unnest(array[
  'vat','paye','social_security','withholding','holidays','bank_formats',
  'mobile_money','currencies','einvoicing','data_protection']) p(code);

-- Existing records continue to use Uganda. The nullable metadata permits
-- explicit unassigned imports without inventing another legal entity.
alter table org.people add column country_code text default 'UG' references org.country,
  add column entity_id text default 'dreniak-limited' references org.entity;
alter table work.projects add column country_code text default 'UG' references org.country,
  add column entity_id text default 'dreniak-limited' references org.entity;
alter table work.records add column country_code text default 'UG' references org.country,
  add column entity_id text default 'dreniak-limited' references org.entity;
alter table fin.records add column country_code text default 'UG' references org.country,
  add column entity_id text default 'dreniak-limited' references org.entity;
create index projects_country on work.projects(country_code) where deleted_at is null;
create index records_country on work.records(country_code,module) where deleted_at is null;
create index finance_country on fin.records(country_code,kind) where deleted_at is null;

-- Read capability derives from the actual, current role assignment. A grant of
-- a similarly named permission cannot turn a staff member into a Director.
create function org.country_capability(p_accept boolean default false) returns boolean
language sql stable security definer set search_path='' as $$
  select rbac.active(rbac.actor_id()) and exists (
    select 1 from rbac.assignments a
    where a.person_id=rbac.actor_id() and a.valid_from<=current_date
      and (a.valid_to is null or a.valid_to>=current_date)
      and (a.role_code in ('central_director','director_eng')
        or (not p_accept and a.role_code='it_admin'))
  );
$$;

create function org.country_workspace() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare can_manage boolean; can_accept boolean;
begin
  if not rbac.active(rbac.actor_id()) then
    raise exception 'An active profile is required.' using errcode='42501';
  end if;
  can_manage:=org.country_capability(false);
  can_accept:=org.country_capability(true);
  return jsonb_build_object(
    'entity',(select to_jsonb(e) from org.entity e),
    'viewer_time_zone',(select p.time_zone from org.people p where p.id=rbac.actor_id()),
    'can_manage',can_manage and rbac.actor_id()=rbac.real_actor_id(),
    'can_accept',can_accept and rbac.actor_id()=rbac.real_actor_id(),
    'countries',(select jsonb_agg(jsonb_build_object(
      'code',c.code,'name',c.name,'default_currency',c.default_currency,
      'time_zone',c.time_zone,'status',c.status,'version',c.version,
      'registrations',case when can_manage then c.registrations else null end,
      'primitives',(select jsonb_agg(jsonb_build_object(
        'code',p.code,'enabled',p.enabled,'configuration',p.configuration,
        'source_url',p.source_url,'source_date',p.source_date,
        'verified_at',p.verified_at,'accepted_at',p.accepted_at,'version',p.version
      ) order by p.code) from org.country_primitives p where p.country_code=c.code)
    ) order by case c.code when 'UG' then 1 when 'KE' then 2 else 3 end) from org.country c)
  );
end $$;

create function org.viewer_time_zone() returns text
language plpgsql stable security definer set search_path='' as $$
begin
  if not rbac.active(rbac.actor_id()) then
    raise exception 'An active profile is required.' using errcode='42501';
  end if;
  return (select p.time_zone from org.people p where p.id=rbac.actor_id());
end $$;

create function org.save_viewer_time_zone(p_time_zone text) returns text
language plpgsql security definer set search_path='' as $$
declare previous text; selected text;
begin
  perform rbac.require_not_impersonating();
  if not rbac.active(rbac.actor_id()) then
    raise exception 'An active profile is required.' using errcode='42501';
  end if;
  selected:=btrim(p_time_zone);
  if selected is null or length(selected) not between 1 and 100
    or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=selected) then
    raise exception 'Choose a valid time zone.' using errcode='22023';
  end if;
  select p.time_zone into previous from org.people p where p.id=rbac.actor_id() for update;
  if previous=selected then return selected; end if;
  update org.people set time_zone=selected where id=rbac.actor_id();
  perform audit.log('person.time_zone_saved','person',rbac.actor_id()::text,
    jsonb_build_object('before',previous,'after',selected));
  return selected;
end $$;

create function org.save_country_registration(p_country text,p_version integer,p_details jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare previous org.country; next_details jsonb; changed jsonb;
begin
  perform rbac.require_not_impersonating();
  if not org.country_capability(false) then
    raise exception 'Only a current Director or Admin can edit country registrations.' using errcode='42501';
  end if;
  if p_details is null or jsonb_typeof(p_details)<>'object'
    or octet_length(p_details::text)>8192 then
    raise exception 'Provide bounded registration details.' using errcode='22023';
  end if;
  if exists(select 1 from jsonb_each(p_details) f
    where f.key not in ('company','tax','social_security','data_protection','address')
      or jsonb_typeof(f.value)<>'string' or length(f.value#>>'{}')>1000) then
    raise exception 'Use only the five registration fields, each at most 1000 characters.' using errcode='22023';
  end if;
  select coalesce(jsonb_object_agg(f.key,btrim(f.value#>>'{}')),'{}'::jsonb)
    into next_details from jsonb_each(p_details) f where btrim(f.value#>>'{}')<>'';
  select * into previous from org.country where code=p_country for update;
  if not found then raise exception 'Unknown operating country.' using errcode='22023'; end if;
  if previous.version is distinct from p_version then
    raise exception 'This country changed. Refresh before saving.' using errcode='40001';
  end if;
  if previous.registrations=next_details then return org.country_workspace(); end if;
  update org.country set registrations=next_details,version=version+1 where code=p_country;
  select jsonb_agg(k order by k) into changed from (
    select jsonb_object_keys(previous.registrations||next_details) k
  ) fields where previous.registrations->k is distinct from next_details->k;
  -- General audit readers must not gain access to registration numbers. The
  -- values remain in the restricted country workspace; hashes bind the edits.
  perform audit.log('country.registration_saved','country',p_country,jsonb_build_object(
    'changed_fields',changed,'version',previous.version+1,
    'before_sha256',encode(sha256(convert_to(previous.registrations::text,'utf8')),'hex'),
    'after_sha256',encode(sha256(convert_to(next_details::text,'utf8')),'hex')));
  return org.country_workspace();
end $$;

create function org.save_country_primitive(p_country text,p_code text,p_version integer,
  p_enabled boolean,p_configuration jsonb,p_source_url text,p_source_date date)
returns jsonb language plpgsql security definer set search_path='' as $$
declare previous org.country_primitives; updated org.country_primitives; source text; material boolean;
begin
  perform rbac.require_not_impersonating();
  if not org.country_capability(false) then
    raise exception 'Only a current Director or Admin can edit country primitives.' using errcode='42501';
  end if;
  if p_enabled is null or p_configuration is null or jsonb_typeof(p_configuration)<>'object'
    or octet_length(p_configuration::text)>16384 then
    raise exception 'Provide an enabled state and bounded configuration object.' using errcode='22023';
  end if;
  source:=nullif(btrim(p_source_url),'');
  if (source is null)<>(p_source_date is null)
    or (source is not null and (length(source)>2048
      or source !~ '^https://[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?([/:?#][^[:space:]@]*)?$'))
    or p_source_date>current_date then
    raise exception 'Use an HTTPS source and a source date no later than today, or leave both empty.' using errcode='22023';
  end if;
  select * into previous from org.country_primitives
    where country_code=p_country and code=p_code for update;
  if not found then raise exception 'Unknown country primitive.' using errcode='22023'; end if;
  if previous.version is distinct from p_version then
    raise exception 'This primitive changed. Refresh before saving.' using errcode='40001';
  end if;
  material:=previous.configuration is distinct from p_configuration
    or previous.source_url is distinct from source or previous.source_date is distinct from p_source_date;
  if not material and previous.enabled=p_enabled then return org.country_workspace(); end if;
  update org.country_primitives set enabled=p_enabled,configuration=p_configuration,
    source_url=source,source_date=p_source_date,version=version+1,
    verified_at=case when material then null else verified_at end,
    verified_by=case when material then null else verified_by end,
    accepted_at=case when material then null else accepted_at end,
    accepted_by=case when material then null else accepted_by end
    where country_code=p_country and code=p_code returning * into updated;
  perform audit.log(case when material then 'country.primitive_saved' else 'country.primitive_toggled' end,
    'country-primitive',p_country||':'||p_code,
    jsonb_build_object('before',to_jsonb(previous),'after',to_jsonb(updated)));
  return org.country_workspace();
end $$;

create function org.review_country_primitive(p_country text,p_code text,p_version integer,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare previous org.country_primitives; updated org.country_primitives;
begin
  perform rbac.require_not_impersonating();
  if p_action is null or p_action not in ('verify','accept') then
    raise exception 'Choose verify or accept.' using errcode='22023';
  end if;
  if not org.country_capability(p_action='accept') then
    raise exception 'This review needs a current Director, or an Admin for verification.' using errcode='42501';
  end if;
  select * into previous from org.country_primitives
    where country_code=p_country and code=p_code for update;
  if not found then raise exception 'Unknown country primitive.' using errcode='22023'; end if;
  if previous.version is distinct from p_version then
    raise exception 'This primitive changed. Refresh before reviewing.' using errcode='40001';
  end if;
  if not previous.enabled or previous.configuration='{}'::jsonb
    or previous.source_url is null or previous.source_date is null then
    raise exception 'Enable and configure this primitive with dated source evidence before reviewing.' using errcode='22023';
  end if;
  if p_action='accept' and previous.verified_at is null then
    raise exception 'Record manual source verification before owner acceptance.' using errcode='22023';
  end if;
  -- This records the named person's review; it does not claim an automated
  -- provider check, legal certification, or hosted acceptance.
  if (p_action='verify' and previous.verified_at is not null)
    or (p_action='accept' and previous.accepted_at is not null) then return org.country_workspace(); end if;
  update org.country_primitives set version=version+1,
    verified_at=case when p_action='verify' then clock_timestamp() else verified_at end,
    verified_by=case when p_action='verify' then rbac.actor_id() else verified_by end,
    accepted_at=case when p_action='accept' then clock_timestamp() else accepted_at end,
    accepted_by=case when p_action='accept' then rbac.actor_id() else accepted_by end
    where country_code=p_country and code=p_code returning * into updated;
  perform audit.log('country.primitive_'||case p_action when 'verify' then 'verified' else 'accepted' end,
    'country-primitive',p_country||':'||p_code,
    jsonb_build_object('before',to_jsonb(previous),'after',to_jsonb(updated),'review','manual source review'));
  return org.country_workspace();
end $$;

create function api.country_workspace() returns jsonb
language sql stable security invoker set search_path='' as $$ select org.country_workspace() $$;
create function api.viewer_time_zone() returns text
language sql stable security invoker set search_path='' as $$ select org.viewer_time_zone() $$;
create function api.save_viewer_time_zone(p_time_zone text) returns text
language sql security invoker set search_path='' as $$ select org.save_viewer_time_zone(p_time_zone) $$;
create function api.save_country_registration(p_country text,p_version integer,p_details jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select org.save_country_registration(p_country,p_version,p_details) $$;
create function api.save_country_primitive(p_country text,p_code text,p_version integer,p_enabled boolean,
  p_configuration jsonb,p_source_url text,p_source_date date) returns jsonb
language sql security invoker set search_path='' as $$
  select org.save_country_primitive(p_country,p_code,p_version,p_enabled,p_configuration,p_source_url,p_source_date)
$$;
create function api.review_country_primitive(p_country text,p_code text,p_version integer,p_action text) returns jsonb
language sql security invoker set search_path='' as $$ select org.review_country_primitive(p_country,p_code,p_version,p_action) $$;

alter table org.entity enable row level security;
alter table org.entity force row level security;
alter table org.country enable row level security;
alter table org.country force row level security;
alter table org.country_primitives enable row level security;
alter table org.country_primitives force row level security;
revoke all on org.entity,org.country,org.country_primitives from public,anon,authenticated,service_role;
create trigger view_as_write_guard before insert or update or delete or truncate on org.entity
  for each statement execute function rbac.block_while_impersonating();
create trigger view_as_write_guard before insert or update or delete or truncate on org.country
  for each statement execute function rbac.block_while_impersonating();
create trigger view_as_write_guard before insert or update or delete or truncate on org.country_primitives
  for each statement execute function rbac.block_while_impersonating();
revoke all on function org.country_capability(boolean),org.country_workspace(),
  org.viewer_time_zone(),org.save_viewer_time_zone(text),api.viewer_time_zone(),api.save_viewer_time_zone(text),
  org.save_country_registration(text,integer,jsonb),org.save_country_primitive(text,text,integer,boolean,jsonb,text,date),
  org.review_country_primitive(text,text,integer,text),api.country_workspace(),
  api.save_country_registration(text,integer,jsonb),api.save_country_primitive(text,text,integer,boolean,jsonb,text,date),
  api.review_country_primitive(text,text,integer,text) from public,anon,authenticated;
grant execute on function org.country_workspace(),org.save_country_registration(text,integer,jsonb),
  org.viewer_time_zone(),org.save_viewer_time_zone(text),api.viewer_time_zone(),api.save_viewer_time_zone(text),
  org.save_country_primitive(text,text,integer,boolean,jsonb,text,date),org.review_country_primitive(text,text,integer,text),
  api.country_workspace(),api.save_country_registration(text,integer,jsonb),
  api.save_country_primitive(text,text,integer,boolean,jsonb,text,date),api.review_country_primitive(text,text,integer,text)
  to authenticated;

commit;
