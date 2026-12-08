-- Region is a filter over existing authority, never an access grant. NULL
-- metadata remains visible in every regional view as explicitly unclassified.
begin;

alter table org.people add column country_version integer not null default 1
  check (country_version>0);

-- Append columns without changing existing projections, financial masking or
-- invoker security. A document inherits only its visible project's country.
create or replace view api.projects with(security_invoker=true) as
 select code,division,title,
 case when division=any(rbac.divisions_for('projects.read')) then budget_ugx end as budget_ugx,
 case when division=any(rbac.divisions_for('projects.read')) then actual_ugx end as actual_ugx,
 progress,country_code,version from work.projects;
create or replace view api.people with(security_invoker=true) as
 select id,full_name,status,principal,country_code,country_version from org.people;
create or replace view api.records with(security_invoker=true) as
 select id,module,division,title,data,status,expires_on,created_by,created_at,
 country_code,version from work.records;
create or replace view api.documents with(security_invoker=true) as
 select d.id,d.division,d.project,d.doc_no,d.title,d.revision,d.status,d.created_at,
 (rbac.active(rbac.actor_id()) and (d.created_by=rbac.actor_id()
   or rbac.can('documents.manage',d.division))) as can_manage,
 rbac.can('documents.release',d.division) as can_release,
 (d.object_key is not null and d.sha256 is not null) as has_file,
 p.country_code
 from docs.files d left join work.projects p on p.code=d.project;

create function work.regional_snapshot(p_country text default null) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
begin
 if not rbac.active(rbac.actor_id()) then
   raise exception 'An active profile is required.' using errcode='42501';
 end if;
 if p_country is not null and p_country not in ('UG','KE','GB') then
   raise exception 'Unknown operating country.' using errcode='22023';
 end if;
 -- Read through exactly the same invoker views as the original snapshot.
 -- Filtering precedes each independent cap; no cross-list client filtering.
 return jsonb_build_object(
 'projects',coalesce((select jsonb_agg(to_jsonb(p)) from (
   select code,title,division,budget_ugx,actual_ugx,progress,country_code,version
   from api.projects where p_country is null or country_code=p_country or country_code is null
   order by code limit 50)p),'[]'::jsonb),
 'documents',coalesce((select jsonb_agg(to_jsonb(d)) from (
   select id,doc_no,title,division,project,revision,status,can_manage,can_release,has_file,country_code
   from api.documents where p_country is null or country_code=p_country or country_code is null
   order by created_at desc,id limit 50)d),'[]'::jsonb),
 'people',coalesce((select jsonb_agg(to_jsonb(p)) from (
   select id,full_name,principal,status,country_code,country_version
   from api.people where p_country is null or country_code=p_country or country_code is null
   order by full_name,id limit 50)p),'[]'::jsonb),
 'records',coalesce((select jsonb_agg(to_jsonb(r)) from (
   select id,module,title,division,status,data,expires_on,country_code,version
   from api.records where p_country is null or country_code=p_country or country_code is null
   order by created_at desc,id limit 50)r),'[]'::jsonb));
end $$;

create function work.regional_register_page(p_module text,p_search text default '',
 p_offset integer default 0,p_country text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not rbac.active(rbac.actor_id()) then
   raise exception 'An active profile is required.' using errcode='42501';
 end if;
 if p_offset is null or p_offset not between 0 and 100000
   or length(coalesce(p_search,''))>200 then
   raise exception 'Invalid register search.' using errcode='22023';
 end if;
 if p_country is not null and p_country not in ('UG','KE','GB') then
   raise exception 'Unknown operating country.' using errcode='22023';
 end if;
 -- The register page's established permission differs from the snapshot
 -- records view. Preserve that narrower management predicate here.
 return coalesce((select jsonb_agg(to_jsonb(r)) from (
   select id,module,division,title,status,expires_on,owner_id,version,data,country_code
   from work.records
   where module=p_module and deleted_at is null
   and division=any(rbac.divisions_for(work.register_permission(p_module)))
   and (coalesce(p_search,'')='' or strpos(lower(title),lower(p_search))>0)
   and (p_country is null or country_code=p_country or country_code is null)
   order by created_at desc,id limit 50 offset p_offset)r),'[]'::jsonb);
end $$;

create function fin.regional_record_page(p_offset integer default 0,p_country text default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not rbac.active(rbac.actor_id()) then
   raise exception 'An active profile is required.' using errcode='42501';
 end if;
 if p_offset is null or p_offset not between 0 and 100000 then
   raise exception 'Invalid financial page.' using errcode='22023';
 end if;
 if p_country is not null and p_country not in ('UG','KE','GB') then
   raise exception 'Unknown operating country.' using errcode='22023';
 end if;
 return coalesce((select jsonb_agg(to_jsonb(r)) from (
   select f.*,a.status as approval_status from fin.records f
   left join approvals.requests a on a.id=f.request_id
   where f.deleted_at is null
   and (f.division=any(rbac.divisions_for('finance.read'))
     or (f.kind in ('expense','requisition') and f.created_by=rbac.actor_id()))
   and (p_country is null or f.country_code=p_country or f.country_code is null)
   order by f.created_at desc,f.id limit 50 offset p_offset)r),'[]'::jsonb);
end $$;

create function work.regional_dashboard(p_country text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if p_country is not null and p_country not in ('UG','KE','GB') then
   raise exception 'Unknown operating country.' using errcode='22023';
 end if;
 -- The existing function validates the active actor and retains the current
 -- approval eligibility and own-checklist calculations without reinterpretation.
 result:=work.dashboard();
 return result||jsonb_build_object(
   'projects',coalesce((select jsonb_agg(jsonb_build_object(
     'code',p.code,'progress',p.progress,'budget_ugx',p.budget_ugx,'actual_ugx',p.actual_ugx,
     'country_code',p.country_code,
     'health',case when p.budget_ugx=0 then 'unavailable'
       when p.actual_ugx::numeric/p.budget_ugx*100<=p.progress+5 then 'green'
       when p.actual_ugx::numeric/p.budget_ugx*100<=p.progress+15 then 'amber' else 'red' end)
     order by p.code) from work.projects p where p.deleted_at is null
     and p.division=any(rbac.divisions_for('projects.read'))
     and (p_country is null or p.country_code=p_country or p.country_code is null)),'[]'::jsonb),
   'headcount',case when rbac.can('people.read') then coalesce((select jsonb_agg(to_jsonb(h)) from (
     select a.division,a.role_code,count(distinct a.person_id) as people
     from rbac.assignments a join org.people p on p.id=a.person_id
     where p.principal='staff' and rbac.active(p.id) and a.valid_from<=current_date
     and (a.valid_to is null or a.valid_to>=current_date)
     and (p_country is null or p.country_code=p_country or p.country_code is null)
     group by a.division,a.role_code order by a.division,a.role_code)h),'[]'::jsonb) else '[]'::jsonb end,
   'scopes',jsonb_build_object('country',p_country,'includes_unclassified',true,
     'pending_on_me','workspace','my_open_checklists','workspace','cash_state','workspace'));
end $$;

create function api.regional_document_library(
 p_search text default '',p_status text default 'all',p_division text default null,
 p_type text default null,p_project text default null,p_offset integer default 0,p_country text default null
) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare items jsonb;
begin
 if not rbac.active(rbac.actor_id()) then
   raise exception 'An active profile is required.' using errcode='42501';
 end if;
 if p_offset is null or p_offset<0 or p_offset>100000
   or p_search is null or length(p_search)>200
   or p_status is null or p_status not in ('all','draft','in_review','released','superseded','withdrawn')
   or (p_division is not null and p_division not in ('ENG','AMG','COR'))
   or (p_type is not null and p_type not in ('RPT','DWG','LTR','CTR','VAR','QTN','PO','INV','MIN','POL','FRM','CRT','PHO','OTH'))
   or (p_project is not null and p_project !~ '^(P[0-9]{3}|CORP|ANY)$')
   or (p_country is not null and p_country not in ('UG','KE','GB')) then
   raise exception 'Invalid document filters.' using errcode='22023';
 end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into items from (
   select f.id,f.doc_no,f.title,f.division,f.project,f.revision,f.status,f.created_at,f.upload_id,
     split_part(f.doc_no,'-',4) as doc_type,
     (f.created_by=rbac.actor_id() or rbac.can('documents.manage',f.division)) as can_manage,
     rbac.can('documents.release',f.division) as can_release,
     f.object_key is not null as has_file,p.country_code
   from docs.files f left join work.projects p on p.code=f.project
   where (p_status='all' or f.status=p_status)
     and (p_division is null or f.division=p_division)
     and (p_type is null or split_part(f.doc_no,'-',4)=p_type)
     and (p_project is null or (p_project='CORP' and f.project is null)
       or (p_project='ANY' and f.project is not null) or f.project=p_project)
     and (p_search='' or strpos(lower(f.doc_no||' '||f.title),lower(p_search))>0)
     and (p_country is null or p.country_code=p_country or p.country_code is null)
   order by f.created_at desc,f.id desc limit 51 offset p_offset
 )q;
 return jsonb_build_object('items',case when jsonb_array_length(items)>50 then items-50 else items end,
   'has_more',jsonb_array_length(items)>50);
end $$;

create function api.regional_document_facets(p_country text default null) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare result jsonb;
begin
 if not rbac.active(rbac.actor_id()) then
   raise exception 'An active profile is required.' using errcode='42501';
 end if;
 if p_country is not null and p_country not in ('UG','KE','GB') then
   raise exception 'Unknown operating country.' using errcode='22023';
 end if;
 with visible as materialized (
   select f.division,f.doc_no,f.project,f.status from docs.files f
   left join work.projects p on p.code=f.project
   where p_country is null or p.country_code=p_country or p.country_code is null
 ) select jsonb_build_object(
   'total',(select count(*) from visible),
   'divisions',coalesce((select jsonb_object_agg(division,n) from (
     select division,count(*) n from visible group by division)d),'{}'::jsonb),
   'types',coalesce((select jsonb_object_agg(t,n) from (
     select split_part(doc_no,'-',4) t,count(*) n from visible group by 1)d),'{}'::jsonb),
   'projects',coalesce((select jsonb_agg(jsonb_build_object('code',project,'division',division,'count',n) order by project)
     from (select project,min(division) division,count(*) n from visible where project is not null group by project)d),'[]'::jsonb),
   'awaiting_review',(select count(*) from visible where status='in_review')
 ) into result;
 return result;
end $$;

create function org.assign_country(p_kind text,p_id text,p_country text,p_version integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare previous_country text; previous_version integer; project work.projects;
 record_row work.records; financial fin.records; person org.people;
begin
 perform rbac.require_not_impersonating();
 if not org.country_capability(false) then
   raise exception 'Only a current Director or Admin can assign an operating country.' using errcode='42501';
 end if;
 if p_kind is null or p_kind not in ('project','record','financial','person')
   or p_id is null or length(p_id) not between 1 and 64
   or p_version is null or p_version not between 1 and 2147483646 then
   raise exception 'Choose a supported record and its current version.' using errcode='22023';
 end if;
 if p_country is not null and p_country not in ('UG','KE','GB') then
   raise exception 'Unknown operating country.' using errcode='22023';
 end if;
 if p_kind='project' then
   select * into project from work.projects where code=p_id for update;
   if not found or not p_id=any(rbac.projects_for()) then
     raise exception 'This project is not available to you.' using errcode='42501';
   end if;
   if project.status='closed' then raise exception 'A closed project cannot change country.' using errcode='22023'; end if;
   previous_country:=project.country_code; previous_version:=project.version;
 elsif p_kind='record' then
   select * into record_row from work.records where id=p_id::uuid for update;
   -- Match the current records-view read policy, including sensitive registers.
   if not found or record_row.deleted_at is not null or not (
     (record_row.module in ('benefits','recruitment','appraisals','contracts')
       and record_row.division=any(rbac.divisions_for('hr.manage')))
     or (record_row.module='suppliers' and (record_row.division=any(rbac.divisions_for('suppliers.manage'))
       or record_row.division=any(rbac.divisions_for('registers.manage'))))
     or (record_row.module not in ('benefits','recruitment','appraisals','contracts','suppliers')
       and (record_row.created_by=rbac.actor_id() or record_row.division=any(rbac.divisions_for('records.read'))))) then
     raise exception 'This record is not available to you.' using errcode='42501';
   end if;
   previous_country:=record_row.country_code; previous_version:=record_row.version;
 elsif p_kind='financial' then
   select * into financial from fin.records where id=p_id::uuid for update;
   if not found or financial.deleted_at is not null or not (
     financial.division=any(rbac.divisions_for('finance.read'))
     or (financial.kind in ('expense','requisition') and financial.created_by=rbac.actor_id())) then
     raise exception 'This financial record is not available to you.' using errcode='42501';
   end if;
   if financial.status<>'draft' then raise exception 'Only a financial draft can change country.' using errcode='22023'; end if;
   previous_country:=financial.country_code; previous_version:=financial.version;
 else
   select * into person from org.people where id=p_id::uuid for update;
   if not found or not (person.id=rbac.actor_id() or rbac.can('people.read')) then
     raise exception 'This person is not available to you.' using errcode='42501';
   end if;
   previous_country:=person.country_code; previous_version:=person.country_version;
 end if;
 if previous_version is distinct from p_version then
   raise exception 'This country assignment changed. Refresh before saving.' using errcode='40001';
 end if;
 if previous_country is distinct from p_country then
   if p_kind='project' then
     update work.projects set country_code=p_country,version=version+1 where code=p_id;
   elsif p_kind='record' then
     update work.records set country_code=p_country,version=version+1 where id=p_id::uuid;
   elsif p_kind='financial' then
     update fin.records set country_code=p_country,version=version+1 where id=p_id::uuid;
   else
     update org.people set country_code=p_country,country_version=country_version+1 where id=p_id::uuid;
   end if;
   perform audit.log('country.assigned','country-assignment',p_kind||':'||p_id,
     jsonb_build_object('kind',p_kind,'id',p_id,'before',previous_country,
       'after',p_country,'previous_version',previous_version,'version',previous_version+1));
   previous_version:=previous_version+1;
 end if;
 return jsonb_build_object('kind',p_kind,'id',p_id,'country_code',p_country,'version',previous_version);
end $$;

create function api.regional_snapshot(p_country text default null) returns jsonb
language sql stable security invoker set search_path='' as $$ select work.regional_snapshot(p_country) $$;
create function api.regional_register_page(p_module text,p_search text default '',p_offset integer default 0,p_country text default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 select work.regional_register_page(p_module,p_search,p_offset,p_country) $$;
create function api.regional_financial_page(p_offset integer default 0,p_country text default null) returns jsonb
language sql stable security invoker set search_path='' as $$ select fin.regional_record_page(p_offset,p_country) $$;
create function api.regional_dashboard(p_country text default null) returns jsonb
language sql stable security invoker set search_path='' as $$ select work.regional_dashboard(p_country) $$;
create function api.assign_country(p_kind text,p_id text,p_country text,p_version integer) returns jsonb
language sql security invoker set search_path='' as $$ select org.assign_country(p_kind,p_id,p_country,p_version) $$;

revoke all on function work.regional_snapshot(text),work.regional_register_page(text,text,integer,text),
 fin.regional_record_page(integer,text),work.regional_dashboard(text),org.assign_country(text,text,text,integer),
 api.regional_snapshot(text),api.regional_register_page(text,text,integer,text),api.regional_financial_page(integer,text),
 api.regional_dashboard(text),api.assign_country(text,text,text,integer),
 api.regional_document_library(text,text,text,text,text,integer,text),api.regional_document_facets(text) from public,anon;
grant execute on function work.regional_snapshot(text),work.regional_register_page(text,text,integer,text),
 fin.regional_record_page(integer,text),work.regional_dashboard(text),org.assign_country(text,text,text,integer),
 api.regional_snapshot(text),api.regional_register_page(text,text,integer,text),api.regional_financial_page(integer,text),
 api.regional_dashboard(text),api.assign_country(text,text,text,integer),
 api.regional_document_library(text,text,text,text,text,integer,text),api.regional_document_facets(text) to authenticated;

commit;
