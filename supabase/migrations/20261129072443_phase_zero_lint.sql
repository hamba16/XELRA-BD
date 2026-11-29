begin;

-- Read-only verification uses one statement snapshot, matching its STABLE API
-- wrappers. It reads events and calls the STABLE audit.stamp helper.
alter function audit.verify() stable;

-- Preserve the verified-upload, current-access and replay rules. Give the
-- empty UUID array an explicit type so plpgsql_check need not infer a cast.
create or replace function hr.sync_field_report(p_client uuid,p_project text,p_body jsonb,p_captured timestamptz) returns text
language plpgsql security definer set search_path='' as $$
declare previous hr.field_reports; item jsonb; ids uuid[]:=array[]::uuid[]; u docs.uploads;
begin
 perform pg_advisory_xact_lock(hashtextextended('field-upload:'||p_client::text,0));
 if not rbac.active(auth.uid()) or p_project is null or not p_project=any(rbac.projects_for()) or not exists(select 1 from org.people where id=auth.uid() and principal in ('staff','contractor')) then raise exception 'You cannot submit reports to this project.'; end if;
 if p_client is null or p_body is null or jsonb_typeof(p_body)<>'object' or octet_length(p_body::text)>65536 or p_captured is null then raise exception 'Invalid report.'; end if;
 if p_body ? 'attachments' then
  if jsonb_typeof(p_body->'attachments')<>'array' or jsonb_array_length(p_body->'attachments')>6 then raise exception 'A report can contain at most six verified photos.'; end if;
  for item in select value from jsonb_array_elements(p_body->'attachments') loop
   select * into u from docs.uploads where id=(item->>'id')::uuid;
   if u.id is null or u.id=any(ids) or u.purpose<>'field' or u.created_by<>auth.uid() or u.report_id<>p_client or u.project<>p_project or u.verified_at is null
    or item is distinct from jsonb_build_object('id',u.id,'key',u.object_key,'sha256',u.sha256,'name',u.original_name,'size',u.byte_size) then raise exception 'A photo is not verified for this report.'; end if;
   ids:=array_append(ids,u.id);
  end loop;
 end if;
 insert into hr.field_reports(client_id,person_id,project,body,captured_at) values(p_client,auth.uid(),p_project,p_body,p_captured) on conflict(client_id) do nothing;
 if found then perform audit.log('field.created','report',p_client::text,jsonb_build_object('photos',cardinality(ids))); return 'created'; end if;
 select * into previous from hr.field_reports where client_id=p_client;
 if previous.person_id<>auth.uid() or previous.project<>p_project or previous.body<>p_body or previous.captured_at<>p_captured then raise exception 'This report identifier already has different content. Your local copy was kept.'; end if;
 return 'duplicate';
end $$;

commit;
