-- Document portal: library filters and facets for the company, division, policy and client views.
-- Forward-only. Both functions are security invoker, so docs.files RLS decides every visible row:
-- staff see their divisions' documents; clients see released documents on their projects only.

create function api.document_library(
  p_search text default '',
  p_status text default 'all',
  p_division text default null,
  p_type text default null,
  p_project text default null,
  p_offset int default 0
) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare items jsonb;
begin
 if p_offset is null or p_offset<0 or p_offset>100000
  or p_search is null or length(p_search)>200
  or p_status is null or p_status not in ('all','draft','in_review','released','superseded','withdrawn')
  or (p_division is not null and p_division not in ('ENG','AMG','COR'))
  or (p_type is not null and p_type not in ('RPT','DWG','LTR','CTR','VAR','QTN','PO','INV','MIN','POL','FRM','CRT','PHO','OTH'))
  or (p_project is not null and p_project !~ '^(P[0-9]{3}|CORP|ANY)$')
 then raise exception 'Invalid document filters.'; end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]') into items from (
  select f.id,f.doc_no,f.title,f.division,f.project,f.revision,f.status,f.created_at,f.upload_id,
   split_part(f.doc_no,'-',4) as doc_type,
   (f.created_by=rbac.actor_id() or rbac.can('documents.manage',f.division)) as can_manage,
   rbac.can('documents.release',f.division) as can_release,
   f.object_key is not null as has_file
  from docs.files f
  where (p_status='all' or f.status=p_status)
   and (p_division is null or f.division=p_division)
   and (p_type is null or split_part(f.doc_no,'-',4)=p_type)
   and (p_project is null
        or (p_project='CORP' and f.project is null)
        or (p_project='ANY' and f.project is not null)
        or f.project=p_project)
   and (p_search='' or strpos(lower(f.doc_no||' '||f.title),lower(p_search))>0)
  order by f.created_at desc,f.id desc limit 51 offset p_offset
 ) q;
 return jsonb_build_object('items',case when jsonb_array_length(items)>50 then items-50 else items end,'has_more',jsonb_array_length(items)>50);
end $$;

create function api.document_facets() returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
  'total',(select count(*) from docs.files),
  'divisions',coalesce((select jsonb_object_agg(division,n) from (select division,count(*) n from docs.files group by division) d),'{}'),
  'types',coalesce((select jsonb_object_agg(t,n) from (select split_part(doc_no,'-',4) t,count(*) n from docs.files group by 1) d),'{}'),
  'projects',coalesce((select jsonb_agg(jsonb_build_object('code',project,'division',division,'count',n) order by project)
     from (select project,min(division) division,count(*) n from docs.files where project is not null group by project) d),'[]'),
  'awaiting_review',(select count(*) from docs.files where status='in_review')
 );
$$;

revoke all on function api.document_library(text,text,text,text,text,int),api.document_facets() from public,anon,authenticated,service_role;
grant execute on function api.document_library(text,text,text,text,text,int),api.document_facets() to authenticated;

-- Policy library (Master Plan section 3: "policy library" for all staff).
-- Every active staff member may read RELEASED policy documents (type POL) in any division.
-- Drafts, reviews and every other document type keep the existing documents.read scope.
create function work.is_active_staff() returns boolean language sql stable security definer set search_path='' as $$
 select rbac.active(rbac.actor_id()) and exists(select 1 from org.people where id=rbac.actor_id() and principal='staff');
$$;
revoke all on function work.is_active_staff() from public,anon,authenticated,service_role;
grant execute on function work.is_active_staff() to authenticated;

create policy files_read_policy_library on docs.files for select to authenticated using (
 deleted_at is null and status='released' and split_part(doc_no,'-',4)='POL' and (select work.is_active_staff()));

alter function work.document_detail(uuid) rename to document_detail_before_policy_library;
create function work.document_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare f docs.files; u docs.uploads;
begin
 select * into f from docs.files where id=p_id;
 if f.id is not null and f.deleted_at is null and f.status='released' and split_part(f.doc_no,'-',4)='POL' and work.is_active_staff()
  and not (f.created_by=rbac.actor_id() or f.division=any(rbac.divisions_for('documents.read'))) then
  select * into u from docs.uploads where id=f.upload_id;
  return jsonb_build_object('document',jsonb_build_object('id',f.id,'doc_no',f.doc_no,'title',f.title,'division',f.division,'project',f.project,
   'revision',f.revision,'status',f.status,'excerpt',f.excerpt,'has_file',f.object_key is not null,'release_request',f.release_request,
   'can_manage',false,'can_release',false,'upload_id',u.id,'file_name',u.original_name,'file_size',u.byte_size,'sha256',u.sha256,'verified_at',u.verified_at),
   'timeline',coalesce((select jsonb_agg(jsonb_build_object('seq',e.seq,'at',e.at,'action',e.action) order by e.seq)
     from audit.events e where e.entity='document' and e.entity_id=f.id::text and e.action in ('document.released','document.revised')),'[]'));
 end if;
 return work.document_detail_before_policy_library(p_id);
end $$;
revoke all on function work.document_detail_before_policy_library(uuid),work.document_detail(uuid) from public,anon,authenticated,service_role;
grant execute on function work.document_detail(uuid) to authenticated;
