import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';

test('regional pages filter before caps and offsets, retaining unclassified records', async () => {
  const { db, as, value } = await database();
  try {
    await db.query(`insert into work.projects(code,division,title,budget_ugx,actual_ugx,country_code,created_by)
      select 'P'||(100+n)::text,'ENG','Synthetic Uganda project '||n,100,10,'UG',$1
      from generate_series(0,54)n`, [id(1)]);
    await db.query(`insert into work.projects(code,division,title,budget_ugx,actual_ugx,country_code,created_by)
      values('P800','ENG','Synthetic Kenya project',300,40,'KE',$1),
      ('P801','AMG','Synthetic Kenya asset project',400,60,'KE',$1),
      ('P900','ENG','Synthetic unclassified project',200,20,null,$1)`, [id(1)]);
    await db.query(`insert into org.people(id,full_name,email,principal,country_code)
      select gen_random_uuid(),'A synthetic Uganda person '||n,'regional-ug-'||n||'@xelra.test','staff','UG'
      from generate_series(1,55)n`);
    await db.query(`insert into org.people(id,full_name,email,principal,country_code)
      values(gen_random_uuid(),'Z synthetic Kenya person','regional-ke@xelra.test','staff','KE'),
      (gen_random_uuid(),'Z synthetic unclassified person','regional-none@xelra.test','staff',null)`);
    for (const table of ['work.records', 'fin.records']) {
      const columns = table === 'work.records' ? 'module,division,title,country_code,created_by,created_at'
        : 'kind,division,title,country_code,created_by,created_at,lines,total_ugx';
      const kind = table === 'work.records' ? 'assets' : 'expense';
      const tail = table === 'work.records' ? '' : `,'[{"description":"Synthetic line","quantity":1,"unit_ugx":10}]'::jsonb,10`;
      await db.query(`insert into ${table}(${columns})
        select '${kind}','ENG','Synthetic UG row '||n,'UG',$1,'2026-12-01'::timestamptz+n*interval '1 minute'${tail}
        from generate_series(1,55)n`, [id(1)]);
      await db.query(`insert into ${table}(${columns})
        select '${kind}','ENG','Synthetic KE row '||n,'KE',$1,'2026-01-01'::timestamptz+n*interval '1 minute'${tail}
        from generate_series(1,51)n`, [id(1)]);
      await db.query(`insert into ${table}(${columns}) values
        ('${kind}','ENG','Synthetic unclassified row',null,$1,'2025-01-01'::timestamptz${tail})`, [id(1)]);
    }
    await db.query(`insert into docs.files(division,project,doc_no,title,created_by,created_at)
      select 'ENG','P100','DRN-ENG-P100-RPT-'||lpad(n::text,4,'0')||'-R00',
      'Synthetic Uganda document '||n,$1,'2026-12-01'::timestamptz+n*interval '1 minute'
      from generate_series(1,55)n`, [id(1)]);
    await db.query(`insert into docs.files(division,project,doc_no,title,created_by,created_at)
      select 'ENG','P800','DRN-ENG-P800-RPT-'||lpad(n::text,4,'0')||'-R00',
      'Synthetic Kenya document '||n,$1,'2026-01-01'::timestamptz+n*interval '1 minute'
      from generate_series(1,51)n`, [id(1)]);
    await db.query(`insert into docs.files(division,project,doc_no,title,created_by,created_at)
      values('ENG','P900','DRN-ENG-P900-RPT-0001-R00','Synthetic unclassified project document',$1,'2025-01-01'),
      ('COR',null,'DRN-COR-CORP-POL-0001-R00','Synthetic corporate document',$1,'2025-01-01')`, [id(1)]);

    await as(id(1), async () => {
      const snapshot = await value("select api.regional_snapshot('KE')");
      assert.deepEqual(Object.keys(snapshot).sort(), ['documents', 'people', 'projects', 'records']);
      assert.deepEqual(snapshot.projects.map(p => p.code), ['P800', 'P801', 'P900']);
      assert.equal(snapshot.projects[0].budget_ugx, 300);
      assert.equal(snapshot.people.length, 2);
      assert.equal(snapshot.people.find(p => p.country_code === null).country_version, 1);
      assert.equal(snapshot.records.length, 50);
      assert.equal(snapshot.documents.length, 50);
      for (const name of ['regional_register_page', 'regional_financial_page']) {
        const page = offset => value(name === 'regional_register_page'
          ? "select api.regional_register_page('assets','',$1,'KE')"
          : "select api.regional_financial_page($1,'KE')", [offset]);
        const first = await page(0), second = await page(50);
        assert.equal(first.length, 50, name);
        assert.equal(second.length, 2, name);
        assert.ok(first.every(r => r.country_code === 'KE'));
        assert.ok(second.some(r => r.country_code === null));
        assert.equal(new Set([...first, ...second].map(r => r.id)).size, 52);
      }
      const first = await value("select api.regional_document_library(p_country=>'KE')");
      const second = await value("select api.regional_document_library(p_offset=>50,p_country=>'KE')");
      assert.equal(first.items.length, 50); assert.equal(first.has_more, true);
      assert.equal(second.items.length, 3); assert.equal(second.has_more, false);
      assert.equal(second.items.filter(d => d.country_code === null).length, 2);
      const facets = await value("select api.regional_document_facets('KE')");
      assert.equal(facets.total, 53); assert.equal(facets.types.RPT, 52); assert.equal(facets.types.POL, 1);
      assert.deepEqual(facets.projects.map(p => p.code), ['P800', 'P900']);
      const gb = await value("select api.regional_snapshot('GB')");
      assert.equal(gb.projects.length, 1); assert.equal(gb.people.length, 1);
      assert.equal(gb.records.length, 1); assert.equal(gb.documents.length, 2);
      const all = await value('select api.regional_snapshot()');
      assert.equal(all.projects.length, 50); assert.equal(all.people.length, 50);
      const dashboard = await value("select api.regional_dashboard('KE')");
      assert.deepEqual(dashboard.projects.map(p => p.code), ['P800', 'P801', 'P900']);
      assert.equal(dashboard.scopes.pending_on_me, 'workspace');
      assert.equal(dashboard.scopes.includes_unclassified, true);
    });
  } finally { await db.close(); }
});

test('regional reads retain external masking, native permissions and current identity checks', async () => {
  const { db, as, value, rows } = await database();
  try {
    await db.exec("update work.projects set country_code='KE',published=true,payment_recorded_at=now(),budget_ugx=1000,actual_ugx=100 where code='P014'");
    await db.exec("update work.projects set country_code='GB' where code='P022'");
    await db.query(`insert into docs.files(division,project,doc_no,title,status,created_by)
      values('ENG','P014','DRN-ENG-P014-RPT-0001-R00','Synthetic client release','released',$1),
      ('ENG','P014','DRN-ENG-P014-RPT-0002-R00','Synthetic internal draft','draft',$1),
      ('AMG','P022','DRN-AMG-P022-RPT-0001-R00','Synthetic unrelated release','released',$1)`, [id(1)]);
    await db.exec("update docs.files set external_shared=true where title='Synthetic client release'");
    await db.query(`insert into work.records(module,division,title,country_code,created_by)
      values('assets','ENG','Synthetic restricted asset','KE',$1),('benefits','ENG','Synthetic private benefit','KE',$1)`, [id(1)]);
    await db.query(`insert into fin.records(kind,division,title,lines,total_ugx,country_code,created_by)
      values('expense','ENG','Synthetic private claim','[{"description":"Synthetic","quantity":1,"unit_ugx":10}]',10,'KE',$1)`, [id(2)]);
    await as(id(5), async () => {
      const snapshot = await value("select api.regional_snapshot('KE')");
      assert.equal(snapshot.projects.length, 1); assert.equal(snapshot.projects[0].code, 'P014');
      assert.equal(snapshot.projects[0].budget_ugx, null); assert.equal(snapshot.projects[0].actual_ugx, null);
      assert.equal(snapshot.documents.length, 1); assert.equal(snapshot.documents[0].status, 'released');
      assert.deepEqual(snapshot.records, []); assert.deepEqual(snapshot.people, []);
      assert.deepEqual(await value("select api.regional_register_page('assets','','0','KE')"), []);
      assert.deepEqual(await value("select api.regional_financial_page(0,'KE')"), []);
      assert.deepEqual((await value("select api.regional_dashboard('KE')")).projects, []);
      assert.equal((await value("select api.regional_document_facets('KE')")).total, 1);
      assert.equal((await value("select api.regional_document_library(p_country=>'KE')")).items.length, 1);
      const visible = await rows('select * from api.projects');
      assert.equal(visible[0].budget_ugx, null); assert.equal(visible[0].actual_ugx, null);
    });
    assert.equal((await as(id(2), () => value("select api.regional_financial_page(0,'KE')"))).length, 1);
    for (const denied of [3, 4, 5, 9, 10]) {
      assert.deepEqual(await as(id(denied), () => value("select api.regional_financial_page(0,'KE')")), []);
    }
    assert.deepEqual(await as(id(6), () => value("select api.regional_register_page('benefits','','0','KE')")), []);
    await db.query("update work.project_members set expires_at=now()-interval '1 second' where person_id=$1", [id(5)]);
    assert.deepEqual((await as(id(5), () => value("select api.regional_snapshot('KE')"))).projects, []);
    await db.query("update org.people set status='suspended' where id=$1", [id(2)]);
    await as(id(2), () => assert.rejects(() => value("select api.regional_financial_page(0,'KE')"), /active profile/));
    await as(id(1), async () => {
      for (const sql of ["select api.regional_snapshot('XX')", "select api.regional_financial_page(0,'XX')",
        "select api.regional_register_page('assets','','0','XX')", "select api.regional_dashboard('XX')",
        "select api.regional_document_facets('XX')", "select api.regional_document_library(p_country=>'XX')"])
        await assert.rejects(() => value(sql), /Unknown operating country|Invalid document filters/);
      await assert.rejects(() => value("select api.regional_financial_page(-1,'KE')"), /Invalid financial page/);
      await assert.rejects(() => value("select api.regional_register_page('assets','',-1,'KE')"), /Invalid register search/);
    });
    await db.exec('set role anon');
    try { await assert.rejects(() => value('select api.regional_snapshot()'), /permission denied/); }
    finally { await db.exec('reset role'); }
  } finally { await db.close(); }
});

test('country assignment requires actual roles and existing visibility, locks versions and audits only changes', async () => {
  const { db, as, value } = await database();
  try {
    const asset = await as(id(1), () => value("select api.create_record('assets','ENG','Synthetic kit','{}')"));
    const claim = await as(id(2), () => value("select api.save_financial_record('requisition','ENG','Synthetic claim','[{\"description\":\"Synthetic\",\"quantity\":1,\"unit_ugx\":10}]')"));
    const assign = (kind, record, country, version) => value('select api.assign_country($1,$2,$3,$4)', [kind, record, country, version]);
    for (const denied of [2, 3, 5, 6, 7, 9, 10]) {
      await as(id(denied), () => assert.rejects(() => assign('project', 'P014', 'KE', 1), /Only a current Director or Admin/));
    }
    // Admin status is not a grant to read or change project/finance metadata.
    await as(id(4), () => assert.rejects(() => assign('project', 'P014', 'KE', 1), /not available/));
    await as(id(4), () => assert.rejects(() => assign('financial', claim, 'KE', 1), /not available/));
    await as(id(8), () => assert.rejects(() => assign('project', 'P022', 'KE', 1), /not available/));
    await as(id(1), async () => {
      assert.equal((await assign('project', 'P014', 'KE', 1)).version, 2);
      await assert.rejects(() => assign('project', 'P014', 'GB', 1), /changed/);
      assert.equal((await assign('project', 'P014', 'KE', 2)).version, 2);
      assert.equal((await assign('record', asset, null, 1)).country_code, null);
      assert.equal((await assign('financial', claim, 'KE', 1)).version, 2);
      assert.equal((await assign('person', id(2), 'GB', 1)).version, 2);
    });
    assert.equal(await value("select count(*)::int from audit.events where action='country.assigned'"), 4);
    const event = await value("select detail from audit.events where action='country.assigned' and entity_id='project:P014'");
    assert.equal(event.before, 'UG'); assert.equal(event.after, 'KE'); assert.equal(event.previous_version, 1); assert.equal(event.version, 2);
    assert.equal(await value('select country_version from org.people where id=$1', [id(2)]), 2);
    assert.equal(await value('select version from work.records where id=$1', [asset]), 2);
    await as(id(2), () => value('select api.submit_financial_record($1)', [claim]));
    await as(id(1), () => assert.rejects(() => assign('financial', claim, 'GB', 3), /Only a financial draft/));
    await db.exec("update work.projects set status='closed' where code='P014'");
    await as(id(1), () => assert.rejects(() => assign('project', 'P014', 'GB', 2), /closed project/));
    await db.query("update rbac.assignments set valid_from=current_date-2,valid_to=current_date-1 where person_id=$1", [id(8)]);
    await as(id(8), () => assert.rejects(() => assign('project', 'P014', 'UG', 2), /Only a current Director or Admin/));
    assert.equal(await value('select ok from audit.verify()'), true);
  } finally { await db.close(); }
});
