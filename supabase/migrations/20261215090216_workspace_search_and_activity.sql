begin;
create table notifications.activity(
 id uuid primary key default gen_random_uuid(),person_id uuid not null references org.people,event text not null,
 project text references work.projects,document_id uuid references docs.files,item_id uuid references work.delivery_items,
 link text not null,created_at timestamptz not null default now(),read_at timestamptz,unique(person_id,event,item_id,document_id));
create index activity_person on notifications.activity(person_id,created_at desc,id);
create index activity_project on notifications.activity(project);
create index activity_document on notifications.activity(document_id);
create index activity_item on notifications.activity(item_id);
alter table notifications.activity enable row level security;
alter table notifications.activity force row level security;
create trigger view_as_write_guard before insert or update or delete or truncate on notifications.activity
 for each statement execute function rbac.block_while_impersonating();
revoke all on notifications.activity from public,anon,authenticated;
grant select on notifications.activity to authenticated;
grant usage on schema notifications to authenticated;
create policy activity_read on notifications.activity for select to authenticated using(person_id=(select rbac.actor_id()) and (select rbac.active(rbac.actor_id()))
 and (project is null or project=any(((select rbac.projects_for())::text[])))
 and (document_id is null or document_id in(select id from docs.files))
 and (item_id is null or item_id in(select id from work.delivery_items)));

create function notifications.delivery_activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into notifications.activity(person_id,event,project,item_id,link)
 select p.id,case when TG_OP='INSERT' then 'Work assigned' else 'Work updated' end,new.project,new.id,
  case when new.project is not null then '/projects?project='||new.project||'&work='||new.id::text else '/maintenance?work='||new.id::text end
 from org.people p where rbac.active(p.id) and (p.id in(new.owner_id,new.created_by) or (new.owner_id is null and rbac.person_can(p.id,'projects.manage',new.division)));
 return new;
end $$;
create trigger delivery_activity after insert or update on work.delivery_items for each row execute function notifications.delivery_activity();
create function notifications.document_activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.external_shared and not old.external_shared and new.status='released' then
  insert into notifications.activity(person_id,event,project,document_id,link)
  select m.person_id,'Document shared',new.project,new.id,'/documents?document='||new.id::text
  from work.project_members m where m.project=new.project and (m.expires_at is null or m.expires_at>now()) and rbac.active(m.person_id);
 end if;
 return new;
end $$;
create trigger document_activity after update of external_shared on docs.files for each row execute function notifications.document_activity();
create function notifications.project_activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.audience='shared' then
  insert into notifications.activity(person_id,event,project,link)
  select m.person_id,'Project update published',new.project,'/projects?project='||new.project
  from work.project_members m where m.project=new.project and (m.expires_at is null or m.expires_at>now()) and rbac.active(m.person_id);
 end if;
 return new;
end $$;
create trigger project_activity after insert on work.project_updates for each row execute function notifications.project_activity();
revoke all on function notifications.delivery_activity(),notifications.document_activity(),notifications.project_activity() from public,anon,authenticated,service_role;

create function api.activity_page(p_offset integer default 0) returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'Invalid activity page.'; end if;
 return coalesce((select jsonb_agg(to_jsonb(a)) from (select id,event,link,created_at,read_at from notifications.activity order by created_at desc,id limit 50 offset p_offset)a),'[]'::jsonb);
end $$;
create function work.read_activity(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 perform rbac.require_not_impersonating();
 if not rbac.active(rbac.actor_id()) then raise exception 'An active profile is required.'; end if;
 update notifications.activity set read_at=coalesce(read_at,now()) where id=p_id and person_id=rbac.actor_id(); return found;
end $$;
create function api.read_activity(p_id uuid) returns boolean language sql security invoker set search_path='' as $$ select work.read_activity(p_id) $$;

create function work.search_client_names(p_query text,p_country text default null) returns table(id uuid,name text)
language sql stable security definer set search_path='' as $$
 select c.id,c.name from work.client_accounts c where rbac.can('projects.manage',c.division) and length(p_query) between 2 and 200 and strpos(lower(c.name),lower(p_query))>0
 and (p_country is null or exists(select 1 from work.projects p where p.client_id=c.id and p.deleted_at is null and rbac.can('projects.manage',p.division) and (p.country_code=p_country or p.country_code is null))) order by c.name,c.id limit 20
$$;
create function work.search_request_titles(p_query text) returns table(id uuid,title text)
language sql stable security definer set search_path='' as $$
 select r.id,r.payload->>'title' from approvals.requests r where rbac.active(rbac.actor_id()) and length(p_query) between 2 and 200
 and (r.requester=rbac.actor_id() or approvals.eligible(rbac.actor_id(),r.id,r.current_step) or r.division=any(rbac.divisions_for('approvals.read')))
 and strpos(lower(coalesce(r.payload->>'title','')),lower(p_query))>0 order by r.created_at desc,r.id limit 20
$$;
create function api.workspace_search(p_query text,p_country text default null) returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin
 if not rbac.active(rbac.actor_id()) or p_query is null or length(p_query)>200 or (p_country is not null and p_country not in ('UG','KE','GB')) then raise exception 'Invalid workspace search.'; end if;
 if length(btrim(p_query))<2 then return '[]'::jsonb; end if;
 return coalesce((select jsonb_agg(to_jsonb(s)) from (
  (select 'project:'||code as id,'Projects' as kind,code||' · '||title as label,'/projects?project='||code as link from api.projects
   where strpos(lower(code||' '||title),lower(p_query))>0 and (p_country is null or country_code=p_country or country_code is null) order by code limit 20)
  union all
  (select 'document:'||id::text,'Documents',doc_no||' · '||title,'/documents?document='||id::text from api.documents
   where strpos(lower(doc_no||' '||title),lower(p_query))>0 and (p_country is null or country_code=p_country or country_code is null) order by created_at desc,id limit 20)
  union all
  (select 'work:'||w.id::text,'Work',w.title,case when w.project is not null then '/projects?project='||w.project||'&work='||w.id::text else '/maintenance?work='||w.id::text end
   from work.delivery_items w left join api.projects p on p.code=w.project left join work.maintenance_countries() a on a.asset_id=w.asset_id where strpos(lower(w.title||' '||w.description),lower(p_query))>0
   and (p_country is null or coalesce(p.country_code,a.country_code)=p_country or coalesce(p.country_code,a.country_code) is null) order by w.updated_at desc,w.id limit 20)
  union all
  select 'request:'||r.id::text,'Requests',r.title,'/requests?request='||r.id::text from work.search_request_titles(p_query) r
  union all
  select 'client:'||id::text,'Clients',name,'/projects?view=clients&client='||id::text from work.search_client_names(p_query,p_country)
 )s),'[]'::jsonb);
end $$;
revoke all on function api.activity_page(integer),work.read_activity(uuid),api.read_activity(uuid),work.search_client_names(text,text),work.search_request_titles(text),api.workspace_search(text,text) from public,anon,service_role;
grant execute on function api.activity_page(integer),work.read_activity(uuid),api.read_activity(uuid),work.search_client_names(text,text),work.search_request_titles(text),api.workspace_search(text,text) to authenticated;
commit;
