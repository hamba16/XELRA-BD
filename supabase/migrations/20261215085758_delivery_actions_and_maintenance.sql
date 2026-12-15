begin;
create table work.delivery_items(
 id uuid primary key,kind text not null check(kind in ('request','delivery','maintenance')),division text not null references org.divisions,
 project text references work.projects,asset_id uuid references work.records,title text not null check(length(btrim(title)) between 1 and 200),
 description text not null default '' check(length(description)<=4000),owner_id uuid references org.people,due_on date,
 status text not null default 'open' check(status in ('open','in_progress','in_review','completed','cancelled')),
 external_shared boolean not null default false,document_id uuid references docs.files,evidence text not null default '' check(length(evidence)<=4000),
 repeat_days integer check(repeat_days between 1 and 3650),previous_item uuid unique references work.delivery_items,
 created_by uuid not null references org.people,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),version integer not null default 1,
 check(project is not null or (kind='maintenance' and asset_id is not null)),check(kind='maintenance' or repeat_days is null));
create index delivery_items_scope on work.delivery_items(division,status,due_on,id);
create index delivery_items_project on work.delivery_items(project,created_at desc,id);
create index delivery_items_asset on work.delivery_items(asset_id,created_at desc,id);
create index delivery_items_owner on work.delivery_items(owner_id,status,due_on);
create index delivery_items_creator on work.delivery_items(created_by);
create index delivery_items_document on work.delivery_items(document_id);
alter table work.delivery_items enable row level security;
alter table work.delivery_items force row level security;
create policy delivery_items_read on work.delivery_items for select to authenticated using((select rbac.active(rbac.actor_id())) and (
 (project=any(((select rbac.projects_for())::text[])) and ((select work.is_active_staff()) or external_shared)
  and (kind<>'request' or created_by=(select rbac.actor_id()) or owner_id=(select rbac.actor_id()) or division=any(((select rbac.divisions_for('projects.manage'))::text[]))))
 or (project is null and (owner_id=(select rbac.actor_id()) or division=any(((select rbac.divisions_for('registers.manage'))::text[]))))));
revoke all on work.delivery_items from public,anon,authenticated;
grant select on work.delivery_items to authenticated;
create table work.delivery_events(
 id bigint generated always as identity primary key,item_id uuid not null references work.delivery_items,actor uuid not null references org.people,
 status text not null,note text not null check(length(note)<=4000),created_at timestamptz not null default now());
create index delivery_events_item on work.delivery_events(item_id,id);
create index delivery_events_actor on work.delivery_events(actor);
alter table work.delivery_events enable row level security;
alter table work.delivery_events force row level security;
create policy delivery_events_read on work.delivery_events for select to authenticated using(item_id in(select id from work.delivery_items));
revoke all on work.delivery_events from public,anon,authenticated;
grant select on work.delivery_events to authenticated;

create function work.delivery_item_visible(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select rbac.active(rbac.actor_id()) and exists(select 1 from work.delivery_items w where w.id=p_id and (
 (w.project=any(rbac.projects_for()) and (work.is_active_staff() or w.external_shared)
  and (w.kind<>'request' or w.created_by=rbac.actor_id() or w.owner_id=rbac.actor_id() or rbac.can('projects.manage',w.division)))
 or (w.project is null and (w.owner_id=rbac.actor_id() or rbac.can('registers.manage',w.division)))))
$$;
revoke all on function work.delivery_item_visible(uuid) from public,anon,service_role;
grant execute on function work.delivery_item_visible(uuid) to authenticated;

create function work.create_delivery_item(p_id uuid,p_kind text,p_project text,p_title text,p_description text default '',p_owner uuid default null,p_due date default null,p_asset uuid default null,p_repeat integer default null,p_shared boolean default false) returns uuid
language plpgsql security definer set search_path='' as $$
declare p work.projects; asset work.records; d text; owner uuid; external boolean; previous work.delivery_items;
begin
 perform rbac.require_not_impersonating();
 if not rbac.active(rbac.actor_id()) then raise exception 'An active profile is required.' using errcode='42501'; end if;
 external:=work.external_reader();
 if p_project is not null then
  select * into p from work.projects where code=p_project for share;
  if p.code is null or p.deleted_at is not null or p.status='closed' or not p_project=any(rbac.projects_for()) then raise exception 'Choose an authorised open project.' using errcode='42501'; end if;
  d:=p.division;
 end if;
 if p_asset is not null then
  select * into asset from work.records where id=p_asset for share;
  if asset.id is null or asset.deleted_at is not null or asset.module not in ('assets','portfolio') or not rbac.can('registers.manage',asset.division)
   or (d is not null and asset.division<>d) then raise exception 'Choose an authorised asset in the same division.' using errcode='42501'; end if;
  d:=asset.division;
 end if;
 if d is null or p_kind is null or p_kind not in ('request','delivery','maintenance') then raise exception 'Choose a project or maintenance asset.'; end if;
 if external then
  if p_kind<>'request' or not exists(select 1 from org.people where id=rbac.actor_id() and principal='client') or p_owner is not null or p_asset is not null or p_repeat is not null then raise exception 'Clients may create requests only for their own projects.' using errcode='42501'; end if;
  owner:=case when rbac.active(p.owner_id) then p.owner_id end;
 elsif not (rbac.can('projects.manage',d) or (p_kind='maintenance' and rbac.can('registers.manage',d))) then raise exception 'You cannot assign work in this division.' using errcode='42501';
 else owner:=p_owner; end if;
 if owner is not null and (not rbac.active(owner) or not exists(select 1 from org.people where id=owner and principal in ('staff','contractor'))
  or (p_project is not null and not (rbac.person_can(owner,'projects.read',d) or exists(select 1 from work.project_members where project=p_project and person_id=owner and (expires_at is null or expires_at>now()))))) then raise exception 'Choose an active project team member as owner.'; end if;
 if p_id is null or length(btrim(coalesce(p_title,''))) not between 1 and 200 or length(coalesce(p_description,''))>4000 or p_shared is null
  or (p_repeat is not null and (p_kind<>'maintenance' or p_repeat not between 1 and 3650 or p_due is null)) then raise exception 'Provide a title, bounded description and valid maintenance interval.'; end if;
 select * into previous from work.delivery_items where id=p_id;
 if previous.id is not null then
  if previous.created_by=rbac.actor_id() and previous.project is not distinct from p_project and previous.kind=p_kind and previous.title=btrim(p_title) and previous.description=coalesce(p_description,'')
   and previous.asset_id is not distinct from p_asset and previous.due_on is not distinct from p_due and previous.repeat_days is not distinct from p_repeat
   and (external or previous.owner_id is not distinct from owner) and previous.external_shared=(external or p_shared) then return p_id; end if;
  raise exception 'This work identifier is already in use.';
 end if;
 insert into work.delivery_items(id,kind,division,project,asset_id,title,description,owner_id,due_on,repeat_days,external_shared,created_by)
 values(p_id,p_kind,d,p_project,p_asset,btrim(p_title),coalesce(p_description,''),owner,p_due,p_repeat,external or p_shared,rbac.actor_id());
 insert into work.delivery_events(item_id,actor,status,note) values(p_id,rbac.actor_id(),'open','Created');
 perform audit.log('delivery.created','delivery',p_id::text,jsonb_build_object('project',p_project,'kind',p_kind,'owner',owner,'due',p_due)); return p_id;
end $$;

create function work.update_delivery_item(p_id uuid,p_version integer,p_status text,p_note text,p_document uuid default null,p_owner uuid default null,p_due date default null) returns integer
language plpgsql security definer set search_path='' as $$
declare w work.delivery_items; manager boolean; next_id uuid;
begin
 perform rbac.require_not_impersonating();
 select * into w from work.delivery_items where id=p_id for update;
 if w.id is null or not work.delivery_item_visible(p_id) then raise exception 'This work item is not available.' using errcode='42501'; end if;
 manager:=rbac.can('projects.manage',w.division) or (w.kind='maintenance' and rbac.can('registers.manage',w.division));
 if w.version is distinct from p_version or w.status in ('completed','cancelled') then raise exception 'This work item changed or is closed. Refresh before saving.'; end if;
 if p_status is null or p_status not in ('open','in_progress','in_review','completed','cancelled') or length(btrim(coalesce(p_note,''))) not between 1 and 4000 then raise exception 'Choose a status and provide a note of 1 to 4000 characters.'; end if;
 if not manager and not (w.owner_id=rbac.actor_id() or (w.kind='request' and w.created_by=rbac.actor_id() and p_status=w.status)) then raise exception 'Only the owner or project manager can update this work.' using errcode='42501'; end if;
 if not manager and (p_owner is distinct from w.owner_id or p_due is distinct from w.due_on) then raise exception 'Only the manager can change ownership and due dates.'; end if;
 if p_status<>w.status and not ((w.status='open' and p_status='in_progress') or (w.status='in_progress' and p_status='in_review')
  or (manager and w.status='in_review' and p_status in ('in_progress','completed')) or (manager and p_status='cancelled')) then raise exception 'Start work, submit evidence for review, then have the manager complete it.'; end if;
 if p_owner is not null and (not rbac.active(p_owner) or not exists(select 1 from org.people where id=p_owner and principal in ('staff','contractor'))
  or (w.project is not null and not (rbac.person_can(p_owner,'projects.read',w.division) or exists(select 1 from work.project_members where project=w.project and person_id=p_owner and (expires_at is null or expires_at>now()))))) then raise exception 'Choose an active project team member as owner.'; end if;
 if p_document is not null then
  perform work.document_detail(p_document);
  if not exists(select 1 from docs.files where id=p_document and project is not distinct from w.project and division=w.division and object_key is not null
   and deleted_at is null and status in ('draft','in_review','released') and (not w.external_shared or (external_shared and status='released'))) then
   raise exception 'Evidence must be an attached document in the same project and division, shared when this work is shared.';
  end if;
 end if;
 update work.delivery_items set status=p_status,evidence=btrim(p_note),document_id=p_document,owner_id=p_owner,due_on=p_due,version=version+1,updated_at=now() where id=p_id;
 insert into work.delivery_events(item_id,actor,status,note) values(p_id,rbac.actor_id(),p_status,btrim(p_note));
 if p_status='completed' and w.repeat_days is not null then
  next_id:=gen_random_uuid();
  insert into work.delivery_items(id,kind,division,project,asset_id,title,description,owner_id,due_on,repeat_days,previous_item,created_by)
  values(next_id,w.kind,w.division,w.project,w.asset_id,w.title,w.description,p_owner,greatest(current_date,coalesce(p_due,current_date))+w.repeat_days,w.repeat_days,w.id,rbac.actor_id());
  insert into work.delivery_events(item_id,actor,status,note) values(next_id,rbac.actor_id(),'open','Next maintenance cycle');
 end if;
 perform audit.log('delivery.updated','delivery',p_id::text,jsonb_build_object('status',p_status,'owner',p_owner,'due',p_due,'document',p_document,'next_item',next_id)); return w.version+1;
end $$;

create function work.maintenance_countries() returns table(asset_id uuid,country_code text) language sql stable security definer set search_path='' as $$
 select r.id,r.country_code from work.records r where rbac.active(rbac.actor_id()) and r.id in (
  select w.asset_id from work.delivery_items w where w.project is null
   and (w.owner_id=rbac.actor_id() or w.division=any(rbac.divisions_for('registers.manage'))))
$$;
revoke all on function work.maintenance_countries() from public,anon,service_role;
grant execute on function work.maintenance_countries() to authenticated;
create function api.delivery_items(p_project text default null,p_asset uuid default null,p_kind text default null,p_open boolean default false,p_offset integer default 0,p_country text default null,p_attention boolean default false) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare result jsonb;
begin
 if p_offset is null or p_offset not between 0 and 100000 or (p_kind is not null and p_kind not in ('request','delivery','maintenance'))
  or (p_country is not null and p_country not in ('UG','KE','GB')) then raise exception 'Invalid work filters.'; end if;
 select coalesce(jsonb_agg(to_jsonb(i)),'[]'::jsonb) into result from (
  select w.*,coalesce(p.country_code,a.country_code) as country_code from work.delivery_items w left join api.projects p on p.code=w.project
  left join work.maintenance_countries() a on a.asset_id=w.asset_id
  where (p_project is null or w.project=p_project) and (p_asset is null or w.asset_id=p_asset) and (p_kind is null or w.kind=p_kind)
  and (not p_open or w.status not in ('completed','cancelled')) and (p_country is null or coalesce(p.country_code,a.country_code)=p_country or coalesce(p.country_code,a.country_code) is null)
  and (not p_attention or w.owner_id=(select rbac.actor_id()) or w.created_by=(select rbac.actor_id())
   or ((w.status='in_review' or w.due_on<current_date) and (w.division=any(((select rbac.divisions_for('projects.manage'))::text[]))
    or (w.kind='maintenance' and w.division=any(((select rbac.divisions_for('registers.manage'))::text[]))))))
  order by case when p_attention then coalesce(w.due_on,current_date+3650) end,w.updated_at desc,w.id limit 51 offset p_offset)i;
 return jsonb_build_object('items',case when jsonb_array_length(result)>50 then result-50 else result end,'has_more',jsonb_array_length(result)>50);
end $$;
create function api.delivery_item_detail(p_id uuid) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare item jsonb;
begin
 select to_jsonb(w) into item from work.delivery_items w where id=p_id;
 if item is null then raise exception 'This work item is not available.' using errcode='42501'; end if;
 return jsonb_build_object('item',item,'events',coalesce((select jsonb_agg(to_jsonb(e)) from (select status,note,created_at from work.delivery_events where item_id=p_id order by id desc limit 100)e),'[]'::jsonb));
end $$;
create function api.create_delivery_item(p_id uuid,p_kind text,p_project text,p_title text,p_description text default '',p_owner uuid default null,p_due date default null,p_asset uuid default null,p_repeat integer default null,p_shared boolean default false) returns uuid language sql security invoker set search_path='' as $$ select work.create_delivery_item(p_id,p_kind,p_project,p_title,p_description,p_owner,p_due,p_asset,p_repeat,p_shared) $$;
create function api.update_delivery_item(p_id uuid,p_version integer,p_status text,p_note text,p_document uuid default null,p_owner uuid default null,p_due date default null) returns integer language sql security invoker set search_path='' as $$ select work.update_delivery_item(p_id,p_version,p_status,p_note,p_document,p_owner,p_due) $$;
do $$ declare fn record; t text; begin
 foreach t in array array['work.delivery_items','work.delivery_events'] loop
  execute format('create trigger view_as_write_guard before insert or update or delete or truncate on %s for each statement execute function rbac.block_while_impersonating()',t);
 end loop;
 for fn in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('work','api')
  and p.proname=any(array['create_delivery_item','update_delivery_item','delivery_items','delivery_item_detail']) loop
  execute format('revoke all on function %s from public,anon,service_role',fn.sig); execute format('grant execute on function %s to authenticated',fn.sig);
 end loop;
end $$;
commit;
