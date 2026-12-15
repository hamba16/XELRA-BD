-- Release does not imply permission to share outside the company.
begin;
alter table docs.files add column external_shared boolean not null default false;
alter table docs.files add column audience_version integer not null default 1 check(audience_version>0);

create function work.external_reader() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from org.people where id=rbac.actor_id() and principal in ('client','contractor','auditor'))
$$;
revoke all on function work.external_reader() from public,anon,service_role;
grant execute on function work.external_reader() to authenticated;
-- Restrictive policy also covers all existing invoker views, search and facets.
create policy files_external_audience on docs.files as restrictive for select to authenticated
 using(not (select work.external_reader()) or external_shared);

alter function work.document_detail(uuid) rename to document_detail_before_audience;
revoke all on function work.document_detail_before_audience(uuid) from public,anon,authenticated,service_role;
create function work.document_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare f docs.files; result jsonb;
begin
 select * into f from docs.files where id=p_id;
 if f.id is null or not rbac.active(rbac.actor_id()) or (work.external_reader() and not f.external_shared) then
  raise exception 'This document is not available to you.' using errcode='42501';
 end if;
 result:=work.document_detail_before_audience(p_id);
 result:=jsonb_set(result,'{document}',(result->'document')||jsonb_build_object('external_shared',f.external_shared,'audience_version',f.audience_version));
 -- External readers receive public lifecycle events, without internal reasons or people.
 if work.external_reader() then
  result:=jsonb_set(result,'{timeline}',coalesce((select jsonb_agg(jsonb_build_object('at',e.at,'action',e.action) order by e.seq)
   from audit.events e where e.entity='document' and e.entity_id=p_id::text
   and e.action in ('document.released','document.revised','document.shared')),'[]'::jsonb));
 end if;
 return result;
end $$;
revoke all on function work.document_detail(uuid) from public,anon,service_role;
grant execute on function work.document_detail(uuid) to authenticated;

create function work.set_document_audience(p_id uuid,p_shared boolean,p_version integer) returns integer
language plpgsql security definer set search_path='' as $$
declare f docs.files;
begin
 perform rbac.require_not_impersonating();
 select * into f from docs.files where id=p_id for update;
 if f.id is null or f.deleted_at is not null or not rbac.can('documents.release',f.division) then
  raise exception 'Only an authorised document releaser can change the audience.' using errcode='42501';
 end if;
 if p_shared is null or f.audience_version is distinct from p_version then raise exception 'The document audience changed. Refresh before saving.'; end if;
 if p_shared and (f.status<>'released' or f.project is null) then raise exception 'Release a project document before sharing it.'; end if;
 if f.external_shared=p_shared then return f.audience_version; end if;
 update docs.files set external_shared=p_shared,audience_version=audience_version+1 where id=p_id;
 perform audit.log(case when p_shared then 'document.shared' else 'document.sharing_revoked' end,'document',p_id::text,
  jsonb_build_object('revision',f.revision,'external_shared',p_shared));
 return f.audience_version+1;
end $$;
create function api.set_document_audience(p_id uuid,p_shared boolean,p_version integer) returns integer
language sql security invoker set search_path='' as $$ select work.set_document_audience(p_id,p_shared,p_version) $$;

-- Comments belong to the immutable revision ID. No comment text enters a notification.
create table docs.comments(
 id uuid primary key,document_id uuid not null references docs.files,author_id uuid not null references org.people,
 body text not null check(length(btrim(body)) between 1 and 4000),page_number integer check(page_number between 1 and 100000),
 audience text not null check(audience in ('internal','shared')),created_at timestamptz not null default now());
create index document_comments_revision on docs.comments(document_id,created_at,id);
create index document_comments_author on docs.comments(author_id);
alter table docs.comments enable row level security;
alter table docs.comments force row level security;
revoke all on docs.comments from public,anon,authenticated;
create trigger view_as_write_guard before insert or update or delete or truncate on docs.comments
 for each statement execute function rbac.block_while_impersonating();
create function work.document_comments(p_id uuid,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform work.document_detail(p_id);
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'Invalid comment page.'; end if;
 return coalesce((select jsonb_agg(to_jsonb(c)) from (
  select c.id,c.body,c.page_number,c.audience,c.created_at,p.full_name as author
  from docs.comments c join org.people p on p.id=c.author_id where c.document_id=p_id
  and (not work.external_reader() or c.audience='shared') order by c.created_at desc,c.id limit 50 offset p_offset)c),'[]'::jsonb);
end $$;
create function work.add_document_comment(p_id uuid,p_comment uuid,p_body text,p_page integer default null,p_audience text default 'internal') returns uuid
language plpgsql security definer set search_path='' as $$
declare f docs.files; previous docs.comments;
begin
 perform rbac.require_not_impersonating();
 select * into f from docs.files where id=p_id for update;
 perform work.document_detail(p_id);
 if p_comment is null or length(btrim(coalesce(p_body,''))) not between 1 and 4000 or p_audience is null or p_audience not in ('internal','shared')
  or (p_page is not null and p_page not between 1 and 100000) then raise exception 'Provide a comment of 1 to 4000 characters and a valid audience.'; end if;
 if f.status not in ('draft','in_review','released') or (work.external_reader() and (p_audience<>'shared' or exists(select 1 from org.people where id=rbac.actor_id() and principal='auditor')))
  or (p_audience='shared' and not f.external_shared) then raise exception 'Comments are not available for this revision and audience.' using errcode='42501'; end if;
 select * into previous from docs.comments where id=p_comment;
 if previous.id is not null then
  if previous.document_id=p_id and previous.author_id=rbac.actor_id() and previous.body=btrim(p_body) and previous.page_number is not distinct from p_page and previous.audience=p_audience then return previous.id; end if;
  raise exception 'This comment identifier is already in use.';
 end if;
 insert into docs.comments(id,document_id,author_id,body,page_number,audience) values(p_comment,p_id,rbac.actor_id(),btrim(p_body),p_page,p_audience);
 perform audit.log('document.comment','document',p_id::text,jsonb_build_object('comment',p_comment,'audience',p_audience));
 return p_comment;
end $$;
create function api.document_comments(p_id uuid,p_offset integer default 0) returns jsonb language sql stable security invoker set search_path='' as $$ select work.document_comments(p_id,p_offset) $$;
create function api.add_document_comment(p_id uuid,p_comment uuid,p_body text,p_page integer default null,p_audience text default 'internal') returns uuid language sql security invoker set search_path='' as $$ select work.add_document_comment(p_id,p_comment,p_body,p_page,p_audience) $$;

-- Prevent old acknowledgement and thread functions from bypassing audience checks.
alter function work.acknowledge_document(uuid,text) rename to acknowledge_document_before_audience;
revoke all on function work.acknowledge_document_before_audience(uuid,text) from public,anon,authenticated,service_role;
create function work.acknowledge_document(p_id uuid,p_name text) returns text language plpgsql security definer set search_path='' as $$
begin
 perform rbac.require_not_impersonating();
 perform work.document_detail(p_id);
 return work.acknowledge_document_before_audience(p_id,p_name);
end $$;
revoke all on function work.acknowledge_document(uuid,text) from public,anon,service_role;
grant execute on function work.acknowledge_document(uuid,text) to authenticated;

-- Lists can stay invoker-secured while adding file and audience data on detail.
alter function work.post_project_message(text,text,uuid,uuid) rename to post_project_message_before_audience;
revoke all on function work.post_project_message_before_audience(text,text,uuid,uuid) from public,anon,authenticated,service_role;
create function work.post_project_message(p_project text,p_body text,p_reply uuid default null,p_document uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
begin
 perform rbac.require_not_impersonating();
 if p_document is not null then
  perform work.document_detail(p_document);
  if not exists(select 1 from docs.files where id=p_document and external_shared) then
   raise exception 'Only externally shared documents can be linked in the shared project discussion.';
  end if;
 end if;
 return work.post_project_message_before_audience(p_project,p_body,p_reply,p_document);
end $$;
revoke all on function work.post_project_message(text,text,uuid,uuid) from public,anon,service_role;
grant execute on function work.post_project_message(text,text,uuid,uuid) to authenticated;

revoke all on function work.set_document_audience(uuid,boolean,integer),api.set_document_audience(uuid,boolean,integer),
 work.document_comments(uuid,integer),api.document_comments(uuid,integer),work.add_document_comment(uuid,uuid,text,integer,text),api.add_document_comment(uuid,uuid,text,integer,text)
 from public,anon,service_role;
grant execute on function work.set_document_audience(uuid,boolean,integer),api.set_document_audience(uuid,boolean,integer),
 work.document_comments(uuid,integer),api.document_comments(uuid,integer),work.add_document_comment(uuid,uuid,text,integer,text),api.add_document_comment(uuid,uuid,text,integer,text)
 to authenticated;
commit;
