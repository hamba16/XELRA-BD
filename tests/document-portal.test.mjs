import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { database, id } from './helpers/database.mjs';
import { verifiedDocument } from './helpers/uploads.mjs';

test('document portal filters and facets stay inside each caller\'s document scope', async () => {
  const { db, as, value, rows } = await database();
  try {
    const report = await as(id(2), () => value("select api.create_document('ENG','P014','RPT','Portal survey report')"));
    await as(id(2), () => value("select api.create_document('ENG','P014','DWG','Portal bridge drawing')"));
    await as(id(2), () => value("select api.create_document('ENG',null,'POL','Portal leave policy')"));
    await as(id(1), () => value("select api.create_document('AMG','P022','RPT','Portal asset condition')"));

    await db.exec('alter view api.documents reset (security_invoker)');
    assert.equal(await value("select reloptions from pg_class where oid='api.documents'::regclass"), null, 'fixture models the hosted default');
    await db.exec(readFileSync('supabase/migrations/20261205123618_documents_view_invoker.sql', 'utf8'));
    const viewOptions = await value("select reloptions from pg_class where oid='api.documents'::regclass");
    assert.ok(viewOptions?.includes('security_invoker=true'), 'documents view uses the querying role');
    const visibleTitles = who => as(id(who), () => rows('select title from api.documents order by title'));
    assert.ok((await visibleTitles(2)).some(row => row.title === 'Portal survey report'), 'Engineering can read its own document');
    assert.equal((await visibleTitles(3)).some(row => row.title === 'Portal survey report'), false, 'Asset Management cannot read an unreleased Engineering document');

    const lib = (who, sql, args) => as(id(who), () => value(sql, args));
    // Type, project and division filters
    const reports = await lib(2, "select api.document_library('', 'all', null, 'RPT')");
    assert.ok(reports.items.length >= 1 && reports.items.every(d => d.doc_type === 'RPT'));
    assert.ok(reports.items.every(d => d.division === 'ENG'), 'engineering staff never see other divisions');
    const p014 = await lib(2, "select api.document_library('', 'all', null, null, 'P014')");
    assert.ok(p014.items.every(d => d.project === 'P014'));
    assert.equal((await lib(1, "select api.document_library('', 'all', null, 'POL', 'CORP')")).items.some(d => d.title === 'Portal leave policy'), true);
    assert.equal((await lib(2, "select api.document_library('', 'all', 'AMG')")).items.length, 0);
    assert.equal((await lib(3, "select api.document_library('', 'all', null, null, 'P014')")).items.length, 0, 'asset staff cannot see engineering projects');

    // Facets only count what the caller can read
    const engFacets = await lib(2, 'select api.document_facets()');
    assert.equal(engFacets.divisions.AMG, undefined);
    assert.equal(engFacets.divisions.COR, undefined);
    assert.ok(engFacets.types.RPT >= 1 && engFacets.types.DWG >= 1);
    const amgFacets = await lib(3, 'select api.document_facets()');
    assert.equal(amgFacets.divisions.ENG, undefined);

    // Clients see nothing until a document is released on a published, paid project
    assert.equal((await lib(5, 'select api.document_facets()')).total, 0);
    await verifiedDocument(db, as, value, id(2), report);
    await as(id(2), () => value('select api.submit_document($1)', [report]));
    await as(id(1), () => value('select api.release_document($1)', [report]));
    await as(id(1), () => value('select api.set_document_audience($1,true,1)', [report]));
    await db.exec("update work.projects set published=true,payment_recorded_at=now() where code='P014'");
    const client = await lib(5, "select api.document_library('', 'all', null, null, 'ANY')");
    assert.deepEqual(client.items.map(d => d.title), ['Portal survey report']);
    assert.equal(client.items[0].can_manage, false);
    assert.equal((await lib(5, 'select api.document_facets()')).total, 1);

    // Policy library: every active staff member reads released policies, nothing else widens
    const policy = await as(id(1), () => value("select id from docs.files where title='Portal leave policy'"));
    assert.equal((await lib(3, "select api.document_library('', 'all', null, 'POL')")).items.length, 0, 'unreleased policy stays private');
    await verifiedDocument(db, as, value, id(2), policy);
    await as(id(2), () => value('select api.submit_document($1)', [policy]));
    await as(id(1), () => value('select api.release_document($1)', [policy]));
    for (const who of [3, 6, 7]) {
      const seen = await lib(who, "select api.document_library('', 'all', null, 'POL')");
      assert.deepEqual(seen.items.map(d => d.title), ['Portal leave policy']);
      assert.equal(seen.items[0].can_manage, false);
      assert.equal((await lib(who, 'select api.document_detail($1)', [policy])).document.can_manage, false);
      assert.equal((await lib(who, 'select api.file_descriptor($1)', [policy])).verified, true);
    }
    assert.deepEqual((await lib(3, "select api.document_library('', 'all', 'ENG')")).items.map(d => d.title), ['Portal leave policy'], 'policy rule opens no other ENG documents');
    for (const who of [5, 9, 10]) assert.equal((await lib(who, "select api.document_library('', 'all', null, 'POL')")).items.length, 0, 'externals are not staff');
    await db.query("update org.people set status='suspended' where id=$1", [id(3)]);
    assert.equal((await lib(3, "select api.document_library('', 'all', null, 'POL')")).items.length, 0);

    // Validation and grants
    await as(id(2), () => assert.rejects(() => value("select api.document_library('', 'all', null, 'XXX')"), /Invalid document filters/));
    await as(id(2), () => assert.rejects(() => value("select api.document_library('', 'all', null, null, 'P14; drop')"), /Invalid document filters/));
    await db.exec('set role anon');
    await assert.rejects(() => value('select api.document_facets()'), /permission denied/);
    await db.exec('reset role');
  } finally { await db.close(); }
});
