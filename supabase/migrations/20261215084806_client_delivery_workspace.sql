begin;
create table work.client_accounts(
 id uuid primary key,division text not null references org.divisions,name text not null check(length(btrim(name)) between 1 and 200),
 owner_id uuid references org.people,notes text not null default '' check(length(notes)<=4000),version integer not null default 1,
 created_by uuid not null references org.people,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index client_accounts_scope on work.client_accounts(division,name,id);
create index client_accounts_owner on work.client_accounts(owner_id);
alter table work.projects add column client_id uuid references work.client_accounts;
create index projects_client on work.projects(client_id) where deleted_at is null;
create table work.project_updates(
 id uuid primary key,project text not null references work.projects,body text not null check(length(btrim(body)) between 1 and 4000),
 audience text not null check(audience in ('internal','shared')),created_by uuid not null references org.people,created_at timestamptz not null default now());
create index project_updates_project on work.project_updates(project,created_at desc,id);
create index project_updates_author on work.project_updates(created_by);
alter table fin.records add column client_visible boolean not null default false;
create table fin.client_receipts(
 id uuid primary key,invoice_id uuid not null references fin.records,amount_ugx bigint not null check(amount_ugx between 1 and 9000000000000),
 reference text not null check(length(btrim(reference)) between 1 and 200),received_on date not null,
 created_by uuid not null references org.people,created_at timestamptz not null default now(),unique(invoice_id,reference));
create index client_receipts_invoice on fin.client_receipts(invoice_id);
create index client_receipts_author on fin.client_receipts(created_by);
do $$ declare t text; begin
 foreach t in array array['work.client_accounts','work.project_updates','fin.client_receipts'] loop
  execute format('alter table %s enable row level security',t);
  execute format('alter table %s force row level security',t);
  execute format('revoke all on %s from public,anon,authenticated',t);
  execute format('create trigger view_as_write_guard before insert or update or delete or truncate on %s for each statement execute function rbac.block_while_impersonating()',t);
 end loop;
end $$;

create function work.save_client_account(p_id uuid,p_division text,p_name text,p_owner uuid default null,p_notes text default '',p_version integer default 0) returns uuid
language plpgsql security definer set search_path='' as $$
declare c work.client_accounts;
begin
 perform rbac.require_not_impersonating();
 if not rbac.can('projects.manage',p_division) then raise exception 'Client management is restricted to this division.' using errcode='42501'; end if;
 if p_id is null or length(btrim(coalesce(p_name,''))) not between 1 and 200 or length(coalesce(p_notes,''))>4000 then raise exception 'Provide a client name and bounded notes.'; end if;
 if p_owner is not null and not exists(select 1 from org.people p where p.id=p_owner and p.principal='staff' and rbac.active(p.id)
  and exists(select 1 from rbac.assignments a where a.person_id=p.id and a.division in (p_division,'COR') and a.valid_from<=current_date and (a.valid_to is null or a.valid_to>=current_date))) then raise exception 'Choose an active staff owner in this division.'; end if;
 select * into c from work.client_accounts where id=p_id for update;
 if c.id is null then
  if p_version<>0 then raise exception 'This client changed. Refresh before saving.'; end if;
  insert into work.client_accounts(id,division,name,owner_id,notes,created_by) values(p_id,p_division,btrim(p_name),p_owner,coalesce(p_notes,''),rbac.actor_id());
 else
  if c.division<>p_division or c.version is distinct from p_version then raise exception 'This client changed. Refresh before saving.'; end if;
  update work.client_accounts set name=btrim(p_name),owner_id=p_owner,notes=coalesce(p_notes,''),version=version+1,updated_at=now() where id=p_id;
 end if;
 perform audit.log('client.saved','client',p_id::text,jsonb_build_object('division',p_division,'owner',p_owner)); return p_id;
end $$;

create function work.save_project_relationship(p_project text,p_client uuid,p_owner uuid,p_published boolean,p_version integer) returns integer
language plpgsql security definer set search_path='' as $$
declare p work.projects;
begin
 perform rbac.require_not_impersonating();
 select * into p from work.projects where code=p_project for update;
 if p.code is null or p.deleted_at is not null or not rbac.can('projects.manage',p.division) then raise exception 'This project cannot be managed by your profile.' using errcode='42501'; end if;
 if p.status='closed' or p.version is distinct from p_version or p_published is null then raise exception 'The project changed or is closed. Refresh before saving.'; end if;
 if p_client is not null and not exists(select 1 from work.client_accounts where id=p_client and division=p.division) then raise exception 'Choose a client in this project division.'; end if;
 if p_owner is not null and not exists(select 1 from org.people where id=p_owner and principal='staff' and rbac.active(p_owner)
  and (rbac.person_can(p_owner,'projects.read',p.division) or exists(select 1 from work.project_members where project=p_project and person_id=p_owner and (expires_at is null or expires_at>now())))) then raise exception 'Choose an active project staff member as owner.'; end if;
 if p.client_id is not null and p.client_id is distinct from p_client then
  delete from work.project_members m using org.people person where m.project=p_project and person.id=m.person_id and person.principal='client';
  update docs.files set external_shared=false,audience_version=audience_version+1 where project=p_project and external_shared;
  update fin.records set client_visible=false,version=version+1 where project=p_project and client_visible;
  perform audit.log('project.client_reassigned','project',p_project,jsonb_build_object('previous_client',p.client_id,'client',p_client,'previous_client_access_revoked',true));
 end if;
 update work.projects set client_id=p_client,owner_id=p_owner,published=p_published,version=version+1 where code=p_project;
 perform audit.log('project.relationship','project',p_project,jsonb_build_object('client',p_client,'owner',p_owner,'published',p_published)); return p.version+1;
end $$;

create function work.publish_project_update(p_id uuid,p_project text,p_body text,p_audience text) returns uuid
language plpgsql security definer set search_path='' as $$
declare p work.projects; previous work.project_updates;
begin
 perform rbac.require_not_impersonating();
 select * into p from work.projects where code=p_project for update;
 if p.code is null or p.deleted_at is not null or not rbac.can('projects.manage',p.division) then raise exception 'You cannot publish updates for this project.' using errcode='42501'; end if;
 if p.status='closed' or p_id is null or length(btrim(coalesce(p_body,''))) not between 1 and 4000 or p_audience is null or p_audience not in ('internal','shared') then raise exception 'Choose an open project, audience and update of 1 to 4000 characters.'; end if;
 select * into previous from work.project_updates where id=p_id;
 if previous.id is not null then
  if previous.project=p_project and previous.created_by=rbac.actor_id() and previous.body=btrim(p_body) and previous.audience=p_audience then return p_id; end if;
  raise exception 'This update identifier is already in use.';
 end if;
 insert into work.project_updates(id,project,body,audience,created_by) values(p_id,p_project,btrim(p_body),p_audience,rbac.actor_id());
 perform audit.log('project.update','project',p_project,jsonb_build_object('update',p_id,'audience',p_audience)); return p_id;
end $$;

create function work.client_portfolio(p_search text default '',p_division text default null,p_country text default null,p_offset integer default 0,p_client uuid default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not rbac.active(rbac.actor_id()) or cardinality(rbac.divisions_for('projects.manage'))=0 then raise exception 'Client oversight is restricted to authorised directors.' using errcode='42501'; end if;
 if p_offset is null or p_offset not between 0 and 100000 or p_search is null or length(p_search)>200
  or (p_division is not null and p_division not in ('ENG','AMG','COR')) or (p_country is not null and p_country not in ('UG','KE','GB')) then raise exception 'Invalid client filters.'; end if;
 select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) into result from (
  select c.id,c.name,c.division,c.owner_id,c.notes,c.version,c.updated_at,owner.full_name as owner_name,
   coalesce(projects.items,'[]'::jsonb) as projects
  from work.client_accounts c left join org.people owner on owner.id=c.owner_id
  left join lateral (select jsonb_agg(jsonb_build_object('code',p.code,'title',p.title,'status',p.status,'progress',p.progress,'country_code',p.country_code,
   'owner_id',p.owner_id,'overdue_milestones',(select count(*) from work.milestones m where m.project=p.code and m.deleted_at is null and m.completed_at is null and m.due_on<current_date),
   'last_update',(select max(u.created_at) from work.project_updates u where u.project=p.code)) order by p.code) as items
   from work.projects p where p.client_id=c.id and p.deleted_at is null and rbac.can('projects.manage',p.division)
   and (p_country is null or p.country_code=p_country or p.country_code is null))projects on true
  where (p_client is null or c.id=p_client) and rbac.can('projects.manage',c.division) and (p_division is null or c.division=p_division)
   and (p_search='' or strpos(lower(c.name),lower(p_search))>0)
   and (p_country is null or projects.items is not null)
  order by c.name,c.id limit 51 offset p_offset)c;
 return jsonb_build_object('items',case when jsonb_array_length(result)>50 then result-50 else result end,'has_more',jsonb_array_length(result)>50);
end $$;

create function work.delivery_project(p_project text,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare p work.projects; internal boolean; manage boolean;
begin
 if not p_project=any(rbac.projects_for()) then raise exception 'This project is not available to you.' using errcode='42501'; end if;
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'Invalid update page.'; end if;
 select * into p from work.projects where code=p_project;
 internal:=work.is_active_staff(); manage:=rbac.can('projects.manage',p.division);
 return jsonb_build_object('project',jsonb_build_object('code',p.code,'title',p.title,'division',p.division,'status',p.status,'progress',p.progress,'version',p.version,
  'country_code',p.country_code,'owner_name',(select full_name from org.people where id=p.owner_id and rbac.active(id)),
  'client_name',(select name from work.client_accounts where id=p.client_id))
  ||case when manage then jsonb_build_object('client_id',p.client_id,'owner_id',p.owner_id,'published',p.published,'payment_recorded',p.payment_recorded_at is not null) else '{}'::jsonb end,
  'can_manage',manage,'can_finance',rbac.can('finance.manage',p.division),'internal',internal,
  'updates',coalesce((select jsonb_agg(to_jsonb(u)) from (select id,body,audience,created_at from work.project_updates
   where project=p_project and (internal or audience='shared') order by created_at desc,id limit 50 offset p_offset)u),'[]'::jsonb),
  'milestones',(work.project_detail(p_project))->'milestones');
end $$;

-- Explicit financial publication is bound to a released invoice document on the same project.
create function fin.publish_client_invoice(p_id uuid,p_version integer,p_visible boolean) returns integer
language plpgsql security definer set search_path='' as $$
declare r fin.records;
begin
 perform rbac.require_not_impersonating();
 select * into r from fin.records where id=p_id for update;
 if r.id is null or r.deleted_at is not null or r.kind<>'invoice' or not rbac.can('finance.manage',r.division) then raise exception 'Only authorised finance staff can publish this invoice.' using errcode='42501'; end if;
 if p_visible is null or r.version is distinct from p_version or r.status not in ('draft','released') then raise exception 'This invoice changed. Refresh before publishing.'; end if;
 if p_visible and not exists(select 1 from docs.files d join work.projects p on p.code=d.project where d.id=r.document_id
  and d.project=r.project and d.division=r.division and d.status='released' and d.external_shared and split_part(d.doc_no,'-',4)='INV'
  and d.upload_id is not null and d.deleted_at is null and p.deleted_at is null and p.status<>'closed') then raise exception 'Link a released, externally shared invoice document in the same open project first.'; end if;
 update fin.records set client_visible=p_visible,status=case when p_visible then 'released' else status end,version=version+1 where id=p_id;
 perform audit.log('invoice.visibility','financial-record',p_id::text,jsonb_build_object('visible',p_visible,'document',r.document_id)); return r.version+1;
end $$;
create function fin.record_client_receipt(p_id uuid,p_invoice uuid,p_amount bigint,p_reference text,p_received date) returns uuid
language plpgsql security definer set search_path='' as $$
declare r fin.records; previous fin.client_receipts; paid bigint;
begin
 perform rbac.require_not_impersonating();
 select * into r from fin.records where id=p_invoice for update;
 if r.id is null or r.deleted_at is not null or r.kind<>'invoice' or r.status<>'released' or not rbac.can('finance.manage',r.division) then raise exception 'This released invoice is not available for payment recording.' using errcode='42501'; end if;
 if p_id is null or p_amount is null or p_amount<=0 or p_received is null or p_received>current_date or length(btrim(coalesce(p_reference,''))) not between 1 and 200 then raise exception 'Provide a positive payment, reference and received date no later than today.'; end if;
 select * into previous from fin.client_receipts where id=p_id;
 if previous.id is not null then
  if previous.invoice_id=p_invoice and previous.amount_ugx=p_amount and previous.reference=btrim(p_reference) and previous.received_on=p_received then return p_id; end if;
  raise exception 'This payment identifier is already in use.';
 end if;
 select coalesce(sum(amount_ugx),0) into paid from fin.client_receipts where invoice_id=p_invoice;
 if p_amount>r.total_ugx-paid then raise exception 'The payment exceeds the remaining recorded invoice balance.'; end if;
 insert into fin.client_receipts(id,invoice_id,amount_ugx,reference,received_on,created_by) values(p_id,p_invoice,p_amount,btrim(p_reference),p_received,rbac.actor_id());
 update work.projects set payment_recorded_at=coalesce(payment_recorded_at,now()) where code=r.project;
 perform audit.log('invoice.payment_recorded','financial-record',p_invoice::text,jsonb_build_object('receipt',p_id,'amount_ugx',p_amount)); return p_id;
end $$;
create function work.client_invoices(p_project text,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare internal boolean;
begin
 if not p_project=any(rbac.projects_for()) then raise exception 'This project is not available to you.' using errcode='42501'; end if;
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'Invalid invoice page.'; end if;
 select rbac.can('finance.read',division) into internal from work.projects where code=p_project;
 if not internal and not exists(select 1 from org.people where id=rbac.actor_id() and principal='client') then return '[]'::jsonb; end if;
 return coalesce((select jsonb_agg(to_jsonb(i)) from (
  select r.id,r.number,r.title,r.total_ugx,r.due_on,r.status,r.version,r.client_visible,r.document_id,
   coalesce(receipts.total,0) as recorded_paid_ugx,r.total_ugx-coalesce(receipts.total,0) as outstanding_ugx,receipts.last_recorded_at
  from fin.records r left join lateral (select sum(amount_ugx) as total,max(created_at) as last_recorded_at from fin.client_receipts where invoice_id=r.id)receipts on true
  where r.project=p_project and r.kind='invoice' and r.deleted_at is null and (internal or (r.client_visible and r.status='released'
   and exists(select 1 from docs.files d where d.id=r.document_id and d.status='released' and d.external_shared and d.deleted_at is null)))
  order by r.created_at desc,r.id limit 50 offset p_offset)i),'[]'::jsonb);
end $$;

create function api.save_client_account(p_id uuid,p_division text,p_name text,p_owner uuid default null,p_notes text default '',p_version integer default 0) returns uuid language sql security invoker set search_path='' as $$ select work.save_client_account(p_id,p_division,p_name,p_owner,p_notes,p_version) $$;
create function api.save_project_relationship(p_project text,p_client uuid,p_owner uuid,p_published boolean,p_version integer) returns integer language sql security invoker set search_path='' as $$ select work.save_project_relationship(p_project,p_client,p_owner,p_published,p_version) $$;
create function api.publish_project_update(p_id uuid,p_project text,p_body text,p_audience text) returns uuid language sql security invoker set search_path='' as $$ select work.publish_project_update(p_id,p_project,p_body,p_audience) $$;
create function api.client_portfolio(p_search text default '',p_division text default null,p_country text default null,p_offset integer default 0,p_client uuid default null) returns jsonb language sql stable security invoker set search_path='' as $$ select work.client_portfolio(p_search,p_division,p_country,p_offset,p_client) $$;
create function api.delivery_project(p_project text,p_offset integer default 0) returns jsonb language sql stable security invoker set search_path='' as $$ select work.delivery_project(p_project,p_offset) $$;
create function api.publish_client_invoice(p_id uuid,p_version integer,p_visible boolean) returns integer language sql security invoker set search_path='' as $$ select fin.publish_client_invoice(p_id,p_version,p_visible) $$;
create function api.record_client_receipt(p_id uuid,p_invoice uuid,p_amount bigint,p_reference text,p_received date) returns uuid language sql security invoker set search_path='' as $$ select fin.record_client_receipt(p_id,p_invoice,p_amount,p_reference,p_received) $$;
create function api.client_invoices(p_project text,p_offset integer default 0) returns jsonb language sql stable security invoker set search_path='' as $$ select work.client_invoices(p_project,p_offset) $$;
do $$ declare fn record; begin
 for fn in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname in ('api','work','fin') and p.proname=any(array['save_client_account','save_project_relationship','publish_project_update','client_portfolio','delivery_project','publish_client_invoice','record_client_receipt','client_invoices']) loop
  execute format('revoke all on function %s from public,anon,service_role',fn.sig);
  execute format('grant execute on function %s to authenticated',fn.sig);
 end loop;
end $$;
commit;
