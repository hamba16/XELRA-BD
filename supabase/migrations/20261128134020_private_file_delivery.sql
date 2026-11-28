begin;

-- A reservation binds bytes to a caller and a business record. Only the private
-- Worker can attest storage verification; the caller must still commit a draft.
create table docs.uploads (
 id uuid primary key,
 purpose text not null check (purpose in ('document','field')),
 document_id uuid references docs.files,
 report_id uuid,
 project text references work.projects(code),
 created_by uuid not null references org.people,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '24 hours',
 original_name text not null,
 content_type text not null,
 byte_size bigint not null check (byte_size between 1 and 20971520),
 sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
 object_key text not null unique,
 expected_upload uuid references docs.uploads,
 verified_at timestamptz,
 check ((purpose='document' and document_id is not null and report_id is null)
     or (purpose='field' and document_id is null and report_id is not null and project is not null))
);
create index uploads_document on docs.uploads(document_id);
create index uploads_report on docs.uploads(report_id,created_by);
create index uploads_owner on docs.uploads(created_by);
create index uploads_expected on docs.uploads(expected_upload);
create index uploads_project on docs.uploads(project);
alter table docs.uploads enable row level security;
alter table docs.uploads force row level security;
-- No direct table grants. Metadata is returned only by bounded, checked RPCs.
revoke all on docs.uploads from public,anon,authenticated,service_role;
alter table docs.files add column upload_id uuid references docs.uploads;
create index files_upload on docs.files(upload_id);

create function docs.validate_upload(p_name text,p_type text,p_size bigint,p_sha text,p_photo boolean)
returns void language plpgsql immutable set search_path='' as $$
declare ext text; allowed text[];
begin
 if p_name is null or length(p_name) not between 1 and 200 or p_name ~ '[\\/\x00-\x1f\x7f]' then
  raise exception 'Choose a plain file name of at most 200 characters.'; end if;
 ext:=lower(substring(p_name from '\.([^.]+)$'));
 allowed:=case ext
 when 'pdf' then array['application/pdf']
 when 'docx' then array['application/vnd.openxmlformats-officedocument.wordprocessingml.document']
 when 'xlsx' then array['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
 when 'pptx' then array['application/vnd.openxmlformats-officedocument.presentationml.presentation']
 when 'dwg' then array['image/vnd.dwg','application/acad']
 when 'dxf' then array['image/vnd.dxf','application/dxf','text/plain']
 when 'jpg' then array['image/jpeg'] when 'jpeg' then array['image/jpeg']
 when 'png' then array['image/png'] when 'webp' then array['image/webp']
 when 'csv' then array['text/csv','application/vnd.ms-excel','text/plain']
 when 'zip' then array['application/zip','application/x-zip-compressed'] end;
 if allowed is null or p_type is null or not p_type=any(allowed) then raise exception 'The file type is not supported or does not match its extension.'; end if;
 if p_size is null or p_size<1 or p_size>20971520 then raise exception 'Files must contain data and be at most 20 MB.'; end if;
 if p_photo and (ext not in ('jpg','jpeg') or p_type<>'image/jpeg' or p_size>460800) then raise exception 'Field photos must be compressed JPEG images up to 450 KB.'; end if;
 if p_sha is null or p_sha !~ '^[0-9a-f]{64}$' then raise exception 'A lowercase SHA-256 checksum is required.'; end if;
end $$;

create function work.begin_file_upload(p_upload uuid,p_purpose text,p_record uuid,p_name text,p_type text,p_size bigint,p_sha256 text,p_project text default null,p_expected uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare f docs.files; u docs.uploads; k text;
begin
 if not rbac.active(auth.uid()) then raise exception 'Sign in with an active profile.'; end if;
 if p_upload is null or p_record is null or p_purpose is null or p_purpose not in ('document','field') then raise exception 'A valid upload and record are required.'; end if;
 perform docs.validate_upload(p_name,p_type,p_size,p_sha256,p_purpose='field');
 -- Always lock the business record before the upload row.
 if p_purpose='document' then
  select * into f from docs.files where id=p_record for update;
  if f.id is null or f.deleted_at is not null or (f.created_by<>auth.uid() and not rbac.can('documents.manage',f.division)) then raise exception 'You cannot attach a file to this document.'; end if;
  if f.upload_id is distinct from p_upload and (f.status<>'draft' or f.upload_id is distinct from p_expected) then raise exception 'The document changed. Reload before attaching a file.'; end if;
  k:='documents/'||f.division||'/'||coalesce(f.project,'CORP')||'/'||split_part(f.doc_no,'-',4)||'/'||f.doc_no||'/'||p_upload::text;
 else
  perform pg_advisory_xact_lock(hashtextextended('field-upload:'||p_record::text,0));
  if p_project is null or not p_project=any(rbac.projects_for()) or not exists(select 1 from org.people where id=auth.uid() and principal in ('staff','contractor')) then raise exception 'You cannot submit photos to this project.'; end if;
  if exists(select 1 from hr.field_reports where client_id=p_record and (person_id<>auth.uid() or project<>p_project)) then raise exception 'This report identifier is already in use.'; end if;
  if exists(select 1 from hr.field_reports where client_id=p_record) and not exists(select 1 from docs.uploads where id=p_upload and report_id=p_record and created_by=auth.uid()) then raise exception 'A synced report cannot receive new photos.'; end if;
  if not exists(select 1 from docs.uploads where id=p_upload) and (select count(*) from docs.uploads where report_id=p_record)>=6 then raise exception 'A field report can contain at most six photos.'; end if;
  k:='photos/'||p_project||'/'||auth.uid()::text||'/'||p_record::text||'/'||p_upload::text||'.jpg';
 end if;
 insert into docs.uploads(id,purpose,document_id,report_id,project,created_by,original_name,content_type,byte_size,sha256,object_key,expected_upload)
 values(p_upload,p_purpose,case when p_purpose='document' then p_record end,case when p_purpose='field' then p_record end,
 case when p_purpose='document' then f.project else p_project end,auth.uid(),p_name,p_type,p_size,p_sha256,k,p_expected)
 on conflict(id) do nothing;
 select * into u from docs.uploads where id=p_upload for update;
 if u.created_by<>auth.uid() or u.purpose<>p_purpose or u.object_key<>k or u.original_name<>p_name or u.content_type<>p_type
 or u.byte_size<>p_size or u.sha256<>p_sha256 or u.expected_upload is distinct from p_expected then raise exception 'This upload identifier already has different content.'; end if;
 if u.verified_at is null then update docs.uploads set expires_at=now()+interval '24 hours' where id=u.id; end if;
 return jsonb_build_object('id',u.id,'sha256',u.sha256,'verified',u.verified_at is not null);
end $$;

create function work.file_upload_target(p_upload uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u docs.uploads; f docs.files;
begin
 select * into u from docs.uploads where id=p_upload;
 if not rbac.active(auth.uid()) or u.id is null or u.created_by<>auth.uid() or (u.verified_at is null and u.expires_at<=now()) then raise exception 'This upload is not available to you.'; end if;
 if u.purpose='document' then
  select * into f from docs.files where id=u.document_id;
  if f.deleted_at is not null or (f.created_by<>auth.uid() and not rbac.can('documents.manage',f.division))
   or (f.upload_id is distinct from u.id and (f.status<>'draft' or f.upload_id is distinct from u.expected_upload)) then raise exception 'The document changed. Reload before attaching a file.'; end if;
 elsif not u.project=any(rbac.projects_for()) or not exists(select 1 from org.people where id=auth.uid() and principal in ('staff','contractor')) then raise exception 'You cannot submit photos to this project.';
 end if;
 return jsonb_build_object('id',u.id,'key',u.object_key,'name',u.original_name,'type',u.content_type,'size',u.byte_size,'sha256',u.sha256,'purpose',u.purpose);
end $$;

create function docs.verify_upload(p_upload uuid,p_sha256 text,p_size bigint) returns boolean
language plpgsql security definer set search_path='' as $$
declare u docs.uploads;
begin
 select * into u from docs.uploads where id=p_upload for update;
 if u.id is null or p_sha256 is distinct from u.sha256 or p_size is distinct from u.byte_size or (u.verified_at is null and u.expires_at<=now()) then raise exception 'Upload verification did not match the reservation.'; end if;
 if u.verified_at is null then update docs.uploads set verified_at=now() where id=u.id; end if;
 return true;
end $$;

create function work.commit_document_upload(p_upload uuid) returns text
language plpgsql security definer set search_path='' as $$
declare u docs.uploads; f docs.files;
begin
 select * into u from docs.uploads where id=p_upload;
 select * into f from docs.files where id=u.document_id for update;
 perform work.file_upload_target(p_upload);
 if u.purpose<>'document' or u.verified_at is null then raise exception 'The file has not been verified in private storage.'; end if;
 if f.upload_id=u.id then return 'attached'; end if;
 update docs.files set object_key=u.object_key,sha256=u.sha256,upload_id=u.id where id=f.id;
 perform audit.log('document.attached','document',f.id::text,jsonb_build_object('upload_id',u.id,'sha256',u.sha256,'bytes',u.byte_size));
 return 'attached';
end $$;

-- Retain the signature for compatibility, but guessed object keys are no longer
-- accepted. Only a receipt verified by the Worker can be attached.
create or replace function work.attach_document(p_id uuid,p_object_key text,p_sha256 text) returns text
language plpgsql security definer set search_path='' as $$
declare u uuid; f docs.files;
begin
 select * into f from docs.files where id=p_id for update;
 if not rbac.active(auth.uid()) or f.id is null or (f.created_by<>auth.uid() and not rbac.can('documents.manage',f.division)) then raise exception 'You cannot attach a file to this document.'; end if;
 if f.status<>'draft' then raise exception 'Only draft documents can receive attachments.'; end if;
 if p_sha256 is null or p_sha256 !~ '^[0-9a-f]{64}$' then raise exception 'A lowercase SHA-256 checksum is required.'; end if;
 select id into u from docs.uploads where document_id=p_id and object_key=p_object_key and sha256=p_sha256 and created_by=auth.uid() and verified_at is not null;
 if u is null then raise exception 'Upload and verify this file before attaching it.'; end if;
 return work.commit_document_upload(u);
end $$;

-- Existing drafts must upload their bytes before entering review. Earlier
-- released records are preserved; no historical audit or migration is rewritten.
alter function work.submit_document(uuid) rename to submit_document_before_verified_upload;
create function work.submit_document(p_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare f docs.files;
begin
 select * into f from docs.files where id=p_id for update;
 if not rbac.active(auth.uid()) or f.id is null or (f.created_by<>auth.uid() and not rbac.can('documents.manage',f.division)) then raise exception 'You cannot submit this document.'; end if;
 if not exists(select 1 from docs.uploads u where u.id=f.upload_id and u.document_id=f.id and u.verified_at is not null and u.object_key=f.object_key and u.sha256=f.sha256) then raise exception 'Upload and verify the file before submitting it.'; end if;
 return work.submit_document_before_verified_upload(p_id);
end $$;
revoke all on function work.submit_document_before_verified_upload(uuid) from public,anon,authenticated,service_role;
revoke all on function work.submit_document(uuid) from public,anon,service_role;
grant execute on function work.submit_document(uuid) to authenticated;

alter function work.release_document(uuid) rename to release_document_before_verified_upload;
create function work.release_document(p_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare f docs.files;
begin
 select * into f from docs.files where id=p_id for update;
 if not rbac.active(auth.uid()) or f.id is null or not rbac.can('documents.release',f.division) then raise exception 'You cannot release this document.'; end if;
 if not exists(select 1 from docs.uploads u where u.id=f.upload_id and u.document_id=f.id and u.verified_at is not null and u.object_key=f.object_key and u.sha256=f.sha256) then raise exception 'Upload and verify the file before releasing it.'; end if;
 return work.release_document_before_verified_upload(p_id);
end $$;
revoke all on function work.release_document_before_verified_upload(uuid) from public,anon,authenticated,service_role;
revoke all on function work.release_document(uuid) from public,anon,service_role;
grant execute on function work.release_document(uuid) to authenticated;

alter function work.document_detail(uuid) rename to document_detail_before_upload_metadata;
create function work.document_detail(p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; u docs.uploads;
begin
 result:=work.document_detail_before_upload_metadata(p_id);
 select u0.* into u from docs.uploads u0 join docs.files f on f.upload_id=u0.id where f.id=p_id;
 return jsonb_set(result,'{document}',(result->'document')||jsonb_build_object('upload_id',u.id,'file_name',u.original_name,'file_size',u.byte_size,'sha256',u.sha256,'verified_at',u.verified_at));
end $$;
revoke all on function work.document_detail_before_upload_metadata(uuid),work.document_detail(uuid) from public,anon,authenticated,service_role;
grant execute on function work.document_detail(uuid) to authenticated;

create or replace function work.acknowledge_document(p_id uuid,p_name text) returns text
language plpgsql security definer set search_path='' as $$
declare f docs.files;
begin
 select * into f from docs.files where id=p_id for share;
 perform work.document_detail(p_id);
 if f.status<>'released' or f.sha256 is null or length(btrim(coalesce(p_name,''))) not between 1 and 200 then raise exception 'A released document and your typed name are required.'; end if;
 perform audit.log('document.acknowledged','document',p_id::text,jsonb_build_object('typed_name',btrim(p_name),'doc_no',f.doc_no,'revision',f.revision,'sha256',f.sha256));
 return 'acknowledged';
end $$;

create or replace function hr.sync_field_report(p_client uuid,p_project text,p_body jsonb,p_captured timestamptz) returns text
language plpgsql security definer set search_path='' as $$
declare previous hr.field_reports; item jsonb; ids uuid[]:='{}'; u docs.uploads;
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

insert into rbac.role_perms(role_code,perm,scope) values
 ('central_director','fieldreports.read','all'),('director_eng','fieldreports.read','division') on conflict do nothing;
drop policy field_reports_read on hr.field_reports;
create policy field_reports_read on hr.field_reports for select to authenticated using (
 (select rbac.active(auth.uid())) and (person_id=(select auth.uid()) or project in
 (select code from work.projects where deleted_at is null and division=any(((select rbac.divisions_for('fieldreports.read'))::text[])))));
alter table hr.field_reports force row level security;
grant select on hr.field_reports to authenticated;
create function api.field_report_page(p_offset int default 0) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare items jsonb;
begin
 if p_offset is null or p_offset<0 or p_offset>100000 then raise exception 'Invalid field report page.'; end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]') into items from (
  select client_id as id,project,captured_at,body->>'note' as note,
   coalesce((select jsonb_agg(jsonb_build_object('id',a->>'id','name',a->>'name','size',a->'size','sha256',a->>'sha256'))
    from jsonb_array_elements(coalesce(body->'attachments','[]')) a),'[]') as photos
  from hr.field_reports order by captured_at desc,client_id desc limit 51 offset p_offset
 ) q;
 return jsonb_build_object('items',case when jsonb_array_length(items)>50 then items-50 else items end,'has_more',jsonb_array_length(items)>50);
end $$;

-- Read-only projections use the existing RLS policies, including payment,
-- publication, assignment expiry, active profile and the IT business-data wall.
create function work.file_descriptor(p_id uuid,p_kind text default 'document') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare f docs.files; u docs.uploads;
begin
 if not rbac.active(auth.uid()) then raise exception 'This file is not available to you.'; end if;
 if p_kind='document' then
  perform work.document_detail(p_id);
  select * into f from docs.files where id=p_id;
  select * into u from docs.uploads where id=f.upload_id and verified_at is not null;
  if f.object_key is null then raise exception 'This file is not available.'; end if;
  return jsonb_build_object('key',f.object_key,'sha256',f.sha256,'size',u.byte_size,'type',coalesce(u.content_type,'application/octet-stream'),'name',coalesce(u.original_name,f.doc_no),'verified',u.id is not null);
 elsif p_kind='field' then
  select * into u from docs.uploads where id=p_id and purpose='field' and verified_at is not null;
  if u.id is null or not exists(select 1 from hr.field_reports r where r.client_id=u.report_id and r.person_id=u.created_by and r.body->'attachments' @> jsonb_build_array(jsonb_build_object('id',u.id))
   and (r.person_id=auth.uid() or r.project in (select code from work.projects where deleted_at is null and division=any(rbac.divisions_for('fieldreports.read'))))) then raise exception 'This file is not available to you.'; end if;
  return jsonb_build_object('key',u.object_key,'sha256',u.sha256,'size',u.byte_size,'type',u.content_type,'name',u.original_name,'verified',true);
 end if;
 raise exception 'Unknown file kind.';
end $$;

create function api.begin_file_upload(p_upload uuid,p_purpose text,p_record uuid,p_name text,p_type text,p_size bigint,p_sha256 text,p_project text default null,p_expected uuid default null) returns jsonb
language sql security invoker set search_path='' as $$ select work.begin_file_upload(p_upload,p_purpose,p_record,p_name,p_type,p_size,p_sha256,p_project,p_expected) $$;
create function api.file_upload_target(p_upload uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select work.file_upload_target(p_upload) $$;
create function api.verify_file_upload(p_upload uuid,p_sha256 text,p_size bigint) returns boolean language sql security invoker set search_path='' as $$ select docs.verify_upload(p_upload,p_sha256,p_size) $$;
create function api.commit_document_upload(p_upload uuid) returns text language sql security invoker set search_path='' as $$ select work.commit_document_upload(p_upload) $$;
create function api.file_descriptor(p_id uuid,p_kind text default 'document') returns jsonb language sql stable security invoker set search_path='' as $$ select work.file_descriptor(p_id,p_kind) $$;

create function api.document_page(p_search text default '',p_status text default 'all',p_division text default null,p_offset int default 0) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare items jsonb;
begin
 if p_offset is null or p_offset<0 or p_offset>100000 or p_search is null or length(p_search)>200 or p_status is null or p_status not in ('all','draft','in_review','released','superseded','withdrawn') or (p_division is not null and p_division not in ('ENG','AMG','COR')) then raise exception 'Invalid document filters.'; end if;
 select coalesce(jsonb_agg(to_jsonb(q)),'[]') into items from (
  select id,doc_no,title,division,project,revision,status,created_at,upload_id,
   (created_by=auth.uid() or rbac.can('documents.manage',division)) as can_manage,rbac.can('documents.release',division) as can_release,object_key is not null as has_file
  from docs.files where (p_status='all' or status=p_status) and (p_division is null or division=p_division)
   and (p_search='' or strpos(lower(doc_no||' '||title),lower(p_search))>0)
  order by created_at desc,id desc limit 51 offset p_offset
 ) q;
 return jsonb_build_object('items',case when jsonb_array_length(items)>50 then items-50 else items end,'has_more',jsonb_array_length(items)>50);
end $$;

revoke all on function docs.validate_upload(text,text,bigint,text,boolean),docs.verify_upload(uuid,text,bigint),
 work.begin_file_upload(uuid,text,uuid,text,text,bigint,text,text,uuid),work.file_upload_target(uuid),work.commit_document_upload(uuid),work.file_descriptor(uuid,text),
 api.begin_file_upload(uuid,text,uuid,text,text,bigint,text,text,uuid),api.file_upload_target(uuid),api.verify_file_upload(uuid,text,bigint),api.commit_document_upload(uuid),api.file_descriptor(uuid,text),api.document_page(text,text,text,int),api.field_report_page(int)
 from public,anon,authenticated,service_role;
grant execute on function work.begin_file_upload(uuid,text,uuid,text,text,bigint,text,text,uuid),work.file_upload_target(uuid),work.commit_document_upload(uuid),work.file_descriptor(uuid,text),
 api.begin_file_upload(uuid,text,uuid,text,text,bigint,text,text,uuid),api.file_upload_target(uuid),api.commit_document_upload(uuid),api.file_descriptor(uuid,text),api.document_page(text,text,text,int),api.field_report_page(int) to authenticated;
grant execute on function docs.verify_upload(uuid,text,bigint),api.verify_file_upload(uuid,text,bigint) to service_role;
grant usage on schema docs to service_role;
commit;
