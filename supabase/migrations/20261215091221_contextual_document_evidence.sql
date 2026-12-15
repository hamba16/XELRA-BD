begin;
-- A relationship change cannot carry another client's conversation or delivery
-- history to a newly assigned client. Empty projects can still be corrected.
create function work.protect_client_relationship() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.client_id is not null and new.client_id is distinct from old.client_id then
  if old.progress>0 or exists(select 1 from work.project_messages where project=old.code)
   or exists(select 1 from work.project_updates where project=old.code)
   or exists(select 1 from work.milestones where project=old.code and published)
   or exists(select 1 from work.delivery_items where project=old.code)
   or exists(select 1 from fin.records where project=old.code and kind='invoice' and status='released') then
   raise exception 'This project has delivery or client history. Create a separate project for a different client.';
  end if;
  new.payment_recorded_at:=null; new.published:=false;
 end if;
 return new;
end $$;
revoke all on function work.protect_client_relationship() from public,anon,authenticated,service_role;
create trigger project_client_history before update of client_id on work.projects for each row execute function work.protect_client_relationship();
-- Evidence follows existing record/request associations, never arbitrary payload IDs.
create function work.request_evidence_ids() returns uuid[] language sql stable security definer set search_path='' as $$
 with visible_requests as materialized (
  select r.id,r.division from approvals.requests r where rbac.active(rbac.actor_id())
   and (r.requester=rbac.actor_id() or approvals.eligible(rbac.actor_id(),r.id,r.current_step) or r.division=any(rbac.divisions_for('approvals.read')))
 ), evidence as (
  select d.id from docs.files d join visible_requests r on r.id=d.release_request and r.division=d.division where d.deleted_at is null
  union select d.id from fin.records f join visible_requests r on r.id=f.request_id and r.division=f.division
   join docs.files d on d.id=f.document_id and d.division=f.division where f.deleted_at is null and d.deleted_at is null
 ) select coalesce(array_agg(id),'{}'::uuid[]) from evidence
$$;
revoke all on function work.request_evidence_ids() from public,anon,service_role;
grant execute on function work.request_evidence_ids() to authenticated;
create policy files_request_evidence on docs.files for select to authenticated using(id=any(((select work.request_evidence_ids())::uuid[])));
alter function work.document_detail(uuid) rename to document_detail_before_request_evidence;
revoke all on function work.document_detail_before_request_evidence(uuid) from public,anon,authenticated,service_role;
create function work.document_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare f docs.files; u docs.uploads;
begin
 if p_id=any(work.request_evidence_ids()) and not work.external_reader() then
  select * into f from docs.files where id=p_id;
  select * into u from docs.uploads where id=f.upload_id;
  return jsonb_build_object('document',jsonb_build_object('id',f.id,'doc_no',f.doc_no,'title',f.title,'division',f.division,'project',f.project,
   'revision',f.revision,'status',f.status,'excerpt',f.excerpt,'has_file',f.object_key is not null,'release_request',f.release_request,
   'can_manage',f.created_by=rbac.actor_id() or rbac.can('documents.manage',f.division),'can_release',rbac.can('documents.release',f.division),
   'external_shared',f.external_shared,'audience_version',f.audience_version,'upload_id',u.id,'file_name',u.original_name,'file_size',u.byte_size,'sha256',u.sha256,'verified_at',u.verified_at),
   'timeline',coalesce((select jsonb_agg(jsonb_build_object('at',e.at,'action',e.action) order by e.seq) from audit.events e
    where e.entity='document' and e.entity_id=p_id::text and e.action in ('document.released','document.revised','document.shared')),'[]'::jsonb));
 end if;
 return work.document_detail_before_request_evidence(p_id);
end $$;
revoke all on function work.document_detail(uuid) from public,anon,service_role;
grant execute on function work.document_detail(uuid) to authenticated;
create function work.request_evidence(p_request uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 perform work.request_detail(p_request);
 select coalesce(jsonb_agg((work.document_detail(d.id))->'document'),'[]'::jsonb) into result
 from docs.files d where d.id=any(work.request_evidence_ids()) and (d.release_request=p_request
  or exists(select 1 from fin.records f where f.request_id=p_request and f.document_id=d.id and f.deleted_at is null));
 return result;
end $$;
create function api.request_evidence(p_request uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select work.request_evidence(p_request) $$;
revoke all on function work.request_evidence(uuid),api.request_evidence(uuid) from public,anon,service_role;
grant execute on function work.request_evidence(uuid),api.request_evidence(uuid) to authenticated;
create function api.client_project_page(p_offset integer default 0) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare result jsonb;
begin
 if p_offset is null or p_offset not between 0 and 100000 then raise exception 'Invalid project page.'; end if;
 select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) into result from (
  select code,title,division,progress,country_code from api.projects order by code limit 51 offset p_offset)p;
 return jsonb_build_object('items',case when jsonb_array_length(result)>50 then result-50 else result end,'has_more',jsonb_array_length(result)>50);
end $$;
revoke all on function api.client_project_page(integer) from public,anon,service_role;
grant execute on function api.client_project_page(integer) to authenticated;
commit;
