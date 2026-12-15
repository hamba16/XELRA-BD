import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';
import { verifiedDocument } from './helpers/uploads.mjs';
test('search and activity recheck document, project, division and active-user authority', async () => {
 const { db, as, value } = await database();
 try {
  const doc=await as(id(2),()=>value("select api.create_document('ENG','P014','RPT','Searchable delivery report')"));
  await verifiedDocument(db,as,value,id(2),doc);
  await as(id(2),()=>value('select api.submit_document($1)',[doc]));
  await as(id(1),()=>value('select api.release_document($1)',[doc]));
  await db.exec("update work.projects set published=true,payment_recorded_at=now() where code='P014'");
  assert.equal((await as(id(5),()=>value("select api.workspace_search('Searchable')"))).length,0);
  await as(id(1),()=>value('select api.set_document_audience($1,true,1)',[doc]));
  assert.equal((await as(id(5),()=>value("select api.workspace_search('Searchable')"))).length,1);
  assert.equal((await as(id(3),()=>value("select api.workspace_search('Searchable')"))).length,0);
  assert.equal((await as(id(4),()=>value("select api.workspace_search('Searchable')"))).length,0);
  const notice=(await as(id(5),()=>value('select api.activity_page()')))[0];
  assert.equal(notice.link,`/documents?document=${doc}`);
  assert.equal(await as(id(3),()=>value('select api.read_activity($1)',[notice.id])),false);
  assert.equal(await as(id(5),()=>value('select api.read_activity($1)',[notice.id])),true);
  await as(id(1),()=>value('select api.set_document_audience($1,false,2)',[doc]));
  assert.equal((await as(id(5),()=>value('select api.activity_page()'))).length,0);
  assert.equal((await as(id(5),()=>value("select api.workspace_search('Searchable')"))).length,0);
  await as(id(8),()=>value("select api.create_delivery_item($1,'request','P014','Searchable work','Private request',$2)",[id(601),id(2)]));
  assert.equal((await as(id(5),()=>value("select api.workspace_search('Searchable work')"))).length,0);
  assert.equal((await as(id(8),()=>value("select api.workspace_search('Searchable work')"))).length,1);
  await as(id(8),()=>value("select api.publish_project_update($1,'P014','Shared progress','shared')",[id(602)]));
  assert.equal((await as(id(5),()=>value('select api.activity_page()'))).length,1);
  await db.query("update work.project_members set expires_at=now()-interval '1 second' where person_id=$1",[id(5)]);
  assert.equal((await as(id(5),()=>value('select api.activity_page()'))).length,0);
  await db.exec('set role anon');
  await assert.rejects(()=>value("select api.workspace_search('report')"),/permission denied/);
  await db.exec('reset role');
 } finally { await db.close(); }
});
