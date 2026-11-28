-- Disposable local/restore validation only. Every synthetic row rolls back.
begin;
do $$
declare owner_id uuid:=gen_random_uuid(); peer_id uuid:=gen_random_uuid(); doc_id uuid; upload_id uuid:=gen_random_uuid(); receipt jsonb; denied boolean;
begin
 if has_function_privilege('authenticated','api.verify_file_upload(uuid,text,bigint)','execute')
 or has_function_privilege('anon','api.begin_file_upload(uuid,text,uuid,text,text,bigint,text,text,uuid)','execute')
 or has_function_privilege('authenticated','work.submit_document_before_verified_upload(uuid)','execute')
 or has_function_privilege('authenticated','work.release_document_before_verified_upload(uuid)','execute')
 or has_table_privilege('authenticated','docs.uploads','INSERT,UPDATE,DELETE,SELECT') then raise exception 'Private upload boundary exposed'; end if;
 if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='docs' and c.relname='uploads' and c.relrowsecurity and c.relforcerowsecurity) then raise exception 'Upload reservations need forced RLS'; end if;
 insert into org.people(id,full_name,email,principal) values(owner_id,'Upload fixture','upload-fixture@xelra.test','staff'),(peer_id,'Other fixture','other-upload-fixture@xelra.test','staff');
 insert into rbac.assignments(person_id,role_code,division) values(owner_id,'staff','ENG'),(peer_id,'staff','ENG');
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 set local role authenticated;
 doc_id:=api.create_document('ENG',null,'RPT','Native private upload fixture');
 perform api.begin_file_upload(upload_id,'document',doc_id,'native.pdf','application/pdf',32,repeat('a',64));
 denied:=false;
 begin perform api.commit_document_upload(upload_id); exception when others then
  if sqlerrm not like '%not been verified%' then raise; end if; denied:=true;
 end;
 if not denied then raise exception 'Unverified upload was attached'; end if;
 reset role;
 set local role service_role;
 perform api.verify_file_upload(upload_id,repeat('a',64),32);
 reset role;
 perform set_config('request.jwt.claim.sub',peer_id::text,true);
 set local role authenticated;
 denied:=false;
 begin perform api.commit_document_upload(upload_id); exception when others then
  if sqlerrm not like '%not available%' then raise; end if; denied:=true;
 end;
 if not denied then raise exception 'Another profile attached a private upload'; end if;
 reset role;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 set local role authenticated;
 perform api.commit_document_upload(upload_id);
 perform api.commit_document_upload(upload_id);
 receipt:=api.file_descriptor(doc_id);
 if receipt->>'sha256'<>repeat('a',64) or not (receipt->>'verified')::boolean then raise exception 'Wrong file receipt'; end if;
 if jsonb_array_length(api.document_page('Native private upload fixture')->'items')<>1 then raise exception 'Owner cannot find uploaded document'; end if;
 perform api.submit_document(doc_id);
 reset role;
 if (select count(*) from audit.events where entity_id=doc_id::text and action='document.attached')<>1 then raise exception 'Attachment replay repeated audit effects'; end if;
 if not (select ok from audit.verify()) then raise exception 'Audit chain failed'; end if;
end $$;
rollback;
