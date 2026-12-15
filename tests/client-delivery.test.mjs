import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';
import { verifiedDocument } from './helpers/uploads.mjs';

test('client portfolios, published updates and invoices keep division and client boundaries', async () => {
 const { db, as, value } = await database();
 try {
  await as(id(8), () => value("select api.save_client_account($1,'ENG','Client One',null,'Private relationship note')", [id(401)]));
  await as(id(1), () => value("select api.save_client_account($1,'AMG','Client Two')", [id(402)]));
  await as(id(8), () => assert.rejects(() => value("select api.save_client_account($1,'AMG','Denied')", [id(403)]), /restricted/));
  await as(id(8), () => value("select api.save_project_relationship('P014',$1,$2,true,1)", [id(401),id(2)]));
  await as(id(1), () => value("select api.save_project_relationship('P022',$1,$2,true,1)", [id(402),id(1)]));
  assert.deepEqual((await as(id(8), () => value('select api.client_portfolio()'))).items.map(c => c.name), ['Client One']);
  assert.equal((await as(id(1), () => value('select api.client_portfolio()'))).items.length, 2);
  await as(id(5), () => assert.rejects(() => value('select api.client_portfolio()'), /restricted/));
  await as(id(5), () => assert.rejects(() => value("select api.delivery_project('P014')"), /not available/));
  await as(id(8), () => value("select api.publish_project_update($1,'P014','Internal margin note','internal')", [id(410)]));
  await as(id(8), () => value("select api.publish_project_update($1,'P014','Survey completed','shared')", [id(411)]));
  await db.exec("update work.projects set payment_recorded_at=now(),country_code='KE' where code='P014'");
  const client = await as(id(5), () => value("select api.delivery_project('P014')"));
  assert.deepEqual(client.updates.map(u => u.body), ['Survey completed']);
  for (const forbidden of ['budget_ugx','actual_ugx','Private relationship note','Internal margin']) assert.equal(JSON.stringify(client).includes(forbidden), false);
  assert.equal((await as(id(8), () => value("select api.client_portfolio('','ENG','UG')"))).items.length,0);
  await as(id(5), () => assert.rejects(() => value("select api.delivery_project('P022')"), /not available/));

  const doc=await as(id(2),()=>value("select api.create_document('ENG','P014','INV','Invoice evidence')"));
  await verifiedDocument(db,as,value,id(2),doc);
  await as(id(2),()=>value('select api.submit_document($1)',[doc]));
  await as(id(1),()=>value('select api.release_document($1)',[doc]));
  const invoice=await as(id(1),()=>value("select api.save_financial_record('invoice','ENG','Survey invoice','[{\"description\":\"Survey\",\"quantity\":1,\"unit_ugx\":50000}]','P014',null,$1)",[doc]));
  await as(id(6),()=>assert.rejects(()=>value('select api.publish_client_invoice($1,1,true)',[invoice]), /externally shared/));
  await as(id(1),()=>value('select api.set_document_audience($1,true,1)',[doc]));
  await as(id(6),()=>value('select api.publish_client_invoice($1,1,true)',[invoice]));
  await as(id(6),()=>value("select api.record_client_receipt($1,$2,20000,'Receipt 1',current_date)",[id(420),invoice]));
  await as(id(6),()=>value("select api.record_client_receipt($1,$2,20000,'Receipt 1',current_date)",[id(420),invoice]));
  await as(id(6),()=>assert.rejects(()=>value("select api.record_client_receipt($1,$2,40000,'Too much',current_date)",[id(421),invoice]),/exceeds/));
  const invoices=await as(id(5),()=>value("select api.client_invoices('P014')"));
  assert.equal(invoices[0].recorded_paid_ugx,20000); assert.equal(invoices[0].outstanding_ugx,30000);
  await as(id(5),()=>assert.rejects(()=>value("select api.record_client_receipt($1,$2,1,'Denied',current_date)",[id(422),invoice]),/not available/));
  await as(id(1),()=>value('select api.set_document_audience($1,false,2)',[doc]));
  assert.equal((await as(id(5),()=>value("select api.client_invoices('P014')"))).length,0);
  await as(id(8),()=>value("select api.save_client_account($1,'ENG','Replacement client')",[id(430)]));
  await as(id(8),()=>assert.rejects(()=>value("select api.save_project_relationship('P014',$1,$2,true,2)",[id(430),id(2)]),/separate project/));
  assert.equal((await as(id(5),()=>value("select api.delivery_project('P014')"))).project.code,'P014');
  await db.query("insert into work.projects(code,division,title,created_by,client_id,published,payment_recorded_at) values('P015','ENG','Empty project',$1,$2,true,now())",[id(8),id(401)]);
  await db.query("insert into work.project_members(project,person_id) values('P015',$1)",[id(5)]);
  await as(id(8),()=>value("select api.save_project_relationship('P015',$1,$2,true,1)",[id(430),id(8)]));
  await as(id(5),()=>assert.rejects(()=>value("select api.delivery_project('P015')"),/not available/));
  assert.equal(await value("select payment_recorded_at is null and not published from work.projects where code='P015'"),true);
 } finally { await db.close(); }
});
