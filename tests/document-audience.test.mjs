import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';
import { verifiedDocument } from './helpers/uploads.mjs';

test('explicit revision sharing covers lists, detail, files, comments, acknowledgements and revocation', async () => {
 const { db, as, value } = await database();
 try {
  const doc = await as(id(2), () => value("select api.create_document('ENG','P014','RPT','Private delivery')"));
  await verifiedDocument(db, as, value, id(2), doc);
  await as(id(2), () => value('select api.submit_document($1)', [doc]));
  await as(id(1), () => value('select api.release_document($1)', [doc]));
  await db.exec("update work.projects set published=true,payment_recorded_at=now() where code='P014'");
  const denied = () => as(id(5), async () => {
   assert.equal((await value('select api.document_library()')).items.length, 0);
   for (const query of ['select api.document_detail($1)', 'select api.file_descriptor($1)', 'select api.document_comments($1)', "select api.acknowledge_document($1,'Client')"])
    await assert.rejects(() => value(query, [doc]), /not available/);
  });
  await denied();
  await as(id(2), () => assert.rejects(() => value('select api.set_document_audience($1,true,1)', [doc]), /authorised/));
  await as(id(1), () => value('select api.set_document_audience($1,true,1)', [doc]));
  await as(id(5), async () => {
   assert.equal((await value('select api.document_library()')).items.length, 1);
   assert.equal((await value('select api.file_descriptor($1)', [doc])).name, 'report.pdf');
   await assert.rejects(() => value("select api.add_document_comment($1,$2,'Secret',null,'internal')", [doc,id(301)]), /not available/);
   await value("select api.add_document_comment($1,$2,'Please clarify page one',1,'shared')", [doc,id(302)]);
   await value("select api.add_document_comment($1,$2,'Please clarify page one',1,'shared')", [doc,id(302)]);
  });
  await as(id(2), () => value("select api.add_document_comment($1,$2,'Internal cost note',null,'internal')", [doc,id(303)]));
  await as(id(5), async () => {
   const comments = await value('select api.document_comments($1)', [doc]);
   assert.equal(comments.length, 1);
   assert.equal(comments[0].body, 'Please clarify page one');
   assert.equal(JSON.stringify(await value('select api.document_detail($1)', [doc])).includes('Internal cost note'), false);
  });
  await as(id(3), () => assert.rejects(() => value('select api.document_detail($1)', [doc]), /not available/));
  await as(id(1), () => assert.rejects(() => value('select api.set_document_audience($1,false,1)', [doc]), /changed/));
  await as(id(1), () => value('select api.set_document_audience($1,false,2)', [doc]));
  await denied();
  const revision = await as(id(1), () => value('select api.create_document_revision($1)', [doc]));
  assert.equal(await value('select external_shared from docs.files where id=$1', [revision]), false);
 } finally { await db.close(); }
});
