import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';
import { verifiedDocument } from './helpers/uploads.mjs';
test('approval evidence grants only the current authorised request evidence and follows eligibility', async () => {
 const { db, as, value } = await database();
 try {
  const doc=await as(id(2),()=>value("select api.create_document('ENG','P014','RPT','Receipt evidence')"));
  await verifiedDocument(db,as,value,id(2),doc);
  await as(id(6),()=>assert.rejects(()=>value('select api.file_descriptor($1)',[doc]),/not available/));
  const claim=await as(id(2),()=>value("select api.save_financial_record('expense','ENG','Equipment expense','[{\"description\":\"Equipment\",\"quantity\":1,\"unit_ugx\":9000000}]','P014',null,$1)",[doc]));
  const request=await as(id(2),()=>value('select api.submit_financial_record($1)',[claim]));
  await as(id(6),async()=>{
   assert.equal((await value('select api.request_evidence($1)',[request]))[0].id,doc);
   assert.equal((await value('select api.file_descriptor($1)',[doc])).verified,true);
   assert.equal((await value('select api.document_library()')).items.length,1);
  });
  for(const principal of [3,4,5,9,10]) await as(id(principal),()=>assert.rejects(()=>value('select api.request_evidence($1)',[request]),/not available/));
  await as(id(6),()=>value('select api.decide_request($1,true)',[request]));
  await as(id(6),()=>assert.rejects(()=>value('select api.file_descriptor($1)',[doc]),/not available/));
  const unrelated=await as(id(2),()=>value("select api.create_document('ENG','P014','RPT','Unrelated file')"));
  await as(id(6),()=>assert.rejects(()=>value('select api.document_detail($1)',[unrelated]),/not available/));
 } finally { await db.close(); }
});
