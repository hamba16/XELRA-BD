import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';

test('delivery ownership, client requests, evidence review and repeat maintenance remain scoped', async () => {
 const { db, as, value } = await database();
 try {
  await db.exec("update work.projects set published=true,payment_recorded_at=now() where code='P014'");
  await as(id(8),()=>value("select api.create_delivery_item($1,'delivery','P014','Review survey','Check levels',$2,current_date,null,null,true)",[id(501),id(2)]));
  await as(id(3),()=>assert.rejects(()=>value('select api.delivery_item_detail($1)',[id(501)]),/not available/));
  assert.equal((await as(id(5),()=>value("select api.delivery_items('P014')"))).items.length,1);
  await as(id(5),()=>assert.rejects(()=>value("select api.update_delivery_item($1,1,'in_progress','Started',null,$2,current_date)",[id(501),id(2)]),/owner or project manager/));
  await as(id(2),()=>value("select api.update_delivery_item($1,1,'in_progress','Started',null,$2,current_date)",[id(501),id(2)]));
  await as(id(2),()=>assert.rejects(()=>value("select api.update_delivery_item($1,2,'completed','Finished',null,$2,current_date)",[id(501),id(2)]),/submit evidence/));
  await as(id(2),()=>value("select api.update_delivery_item($1,2,'in_review','Levels checked against survey notes',null,$2,current_date)",[id(501),id(2)]));
  await as(id(8),()=>value("select api.update_delivery_item($1,3,'completed','Evidence accepted',null,$2,current_date)",[id(501),id(2)]));
  await as(id(8),()=>assert.rejects(()=>value("select api.update_delivery_item($1,3,'completed','Replay',null,$2,current_date)",[id(501),id(2)]),/changed or is closed/));
  await as(id(5),()=>value("select api.create_delivery_item($1,'request','P014','Clarify drainage','Please explain the outlet')",[id(502)]));
  await as(id(5),()=>assert.rejects(()=>value("select api.create_delivery_item($1,'delivery','P014','Assign work')",[id(503)]),/Clients may create requests/));
  await as(id(5),()=>assert.rejects(()=>value("select api.create_delivery_item($1,'request','P022','Wrong client')",[id(504)]),/authorised open project/));
  assert.equal((await as(id(8),()=>value("select api.delivery_items('P014',null,'request')"))).items.length,1);
  // A second client on the same project cannot read the first client's private request.
  await db.query("insert into org.people(id,full_name,email,principal) values($1,'Second synthetic client','client2@xelra.test','client')",[id(11)]);
  await db.query("insert into work.project_members(project,person_id) values('P014',$1)",[id(11)]);
  await as(id(11),()=>assert.rejects(()=>value('select api.delivery_item_detail($1)',[id(502)]),/not available/));
  const asset=await as(id(1),()=>value("select api.create_record('assets','AMG','Test pump','{}')"));
  await db.query("update work.records set country_code='KE' where id=$1",[asset]);
  await as(id(1),()=>value("select api.create_delivery_item($1,'maintenance',null,'Pump service','Inspect seals',$2,current_date,$3,30,false)",[id(505),id(3),asset]));
  assert.equal((await as(id(1),()=>value("select api.delivery_items(p_kind=>'maintenance',p_country=>'UG')"))).items.length,0);
  assert.equal((await as(id(3),()=>value("select api.delivery_items(p_kind=>'maintenance',p_country=>'KE')"))).items.length,1);
  await as(id(3),()=>value("select api.update_delivery_item($1,1,'in_progress','Inspection started',null,$2,current_date)",[id(505),id(3)]));
  await as(id(3),()=>value("select api.update_delivery_item($1,2,'in_review','Seals inspected; no leak',null,$2,current_date)",[id(505),id(3)]));
  await as(id(1),()=>value("select api.update_delivery_item($1,3,'completed','Inspection accepted',null,$2,current_date)",[id(505),id(3)]));
  assert.equal(await value('select count(*)::int from work.delivery_items where previous_item=$1',[id(505)]),1);
  assert.equal(await value('select due_on=current_date+30 from work.delivery_items where previous_item=$1',[id(505)]),true);
  await db.query("insert into work.delivery_items(id,kind,division,project,title,owner_id,due_on,created_by) select gen_random_uuid(),'delivery','ENG','P014','Other team task '||n,$1,current_date+30,$1 from generate_series(1,55)n",[id(8)]);
  await db.query("insert into work.delivery_items(id,kind,division,project,title,owner_id,due_on,created_by,updated_at) values($1,'delivery','ENG','P014','Older work needing me',$2,current_date-1,$3,now()-interval '30 days')",[id(506),id(2),id(8)]);
  const attention = await as(id(2),()=>value('select api.delivery_items(p_open=>true,p_attention=>true)'));
  assert.deepEqual(attention.items.map(item=>item.title),['Older work needing me']);
  await db.query("update org.people set status='suspended' where id=$1",[id(3)]);
  assert.equal((await as(id(3),()=>value('select api.delivery_items()'))).items.length,0);
 } finally { await db.close(); }
});
