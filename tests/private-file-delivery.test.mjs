import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { database, id } from './helpers/database.mjs';
import { verifiedDocument } from './helpers/uploads.mjs';

test('document uploads require verified, owned receipts; stale writes, roles and replay stay bounded', async () => {
  const { db, as, value, rows } = await database();
  const sha = 'a'.repeat(64);
  try {
    const doc = await as(id(2), () => value("select api.create_document('ENG','P014','RPT','Upload test')"));
    const upload = randomUUID();
    const begin = (who, n = upload, name = 'report.pdf', hash = sha, expected = null) => as(who, () => value("select api.begin_file_upload($1,'document',$2,$3,'application/pdf',32,$4,null,$5)", [n, doc, name, hash, expected]));
    for (const who of [3, 4, 5, 6, 7, 9, 10]) await assert.rejects(() => begin(id(who)), /cannot attach/);
    await assert.rejects(() => begin(id(2), upload, '../report.pdf'), /plain file name/);
    await assert.rejects(() => begin(id(2), upload, 'report.exe'), /type is not supported/);
    await begin(id(2)); await begin(id(2));
    assert.equal(await value('select count(*)::int from docs.uploads'), 1);
    await assert.rejects(() => begin(id(2), upload, 'other.pdf'), /different content/);
    await as(id(3), () => assert.rejects(() => value('select api.file_upload_target($1)', [upload]), /not available/));
    await as(id(2), () => assert.rejects(() => value('select api.verify_file_upload($1,$2,32)', [upload, sha]), /permission denied/));
    await as(id(2), () => assert.rejects(() => value('select api.commit_document_upload($1)', [upload]), /not been verified/));
    await as(id(2), () => assert.rejects(() => value('select api.submit_document($1)', [doc]), /Upload and verify/));
    await as(id(2), () => assert.rejects(() => value('select work.submit_document_before_verified_upload($1)', [doc]), /permission denied/));
    await as(id(2), () => assert.rejects(() => rows('select * from docs.uploads'), /permission denied/));
    await db.exec('set role service_role');
    await assert.rejects(() => value('select api.verify_file_upload($1,$2,33)', [upload, sha]), /did not match/);
    await value('select api.verify_file_upload($1,$2,32)', [upload, sha]);
    await db.exec('reset role');
    assert.equal(await as(id(2), () => value('select api.commit_document_upload($1)', [upload])), 'attached');
    await as(id(2), () => value('select api.commit_document_upload($1)', [upload]));
    assert.equal(await value("select count(*)::int from audit.events where action='document.attached'"), 1);
    // Two replacements start against the same attachment. Only the first commit wins.
    const first = randomUUID(), second = randomUUID();
    await begin(id(2), first, 'report.pdf', 'b'.repeat(64), upload);
    await begin(id(2), second, 'report.pdf', 'c'.repeat(64), upload);
    await db.exec('set role service_role');
    await value('select api.verify_file_upload($1,$2,32)', [first, 'b'.repeat(64)]);
    await value('select api.verify_file_upload($1,$2,32)', [second, 'c'.repeat(64)]);
    await db.exec('reset role');
    await as(id(2), () => value('select api.commit_document_upload($1)', [first]));
    await as(id(2), () => assert.rejects(() => value('select api.commit_document_upload($1)', [second]), /document changed/));
    await as(id(2), () => value('select api.submit_document($1)', [doc]));
    await assert.rejects(() => begin(id(2), randomUUID(), 'report.pdf', sha, first), /document changed/);
    await as(id(2), () => assert.rejects(() => value('select api.release_document($1)', [doc]), /cannot release/));
    await as(id(1), () => value('select api.release_document($1)', [doc]));
    assert.equal((await as(id(2), () => value('select api.file_descriptor($1)', [doc]))).sha256, 'b'.repeat(64));
    await as(id(5), () => assert.rejects(() => value('select api.file_descriptor($1)', [doc]), /not available/));
    await db.exec("update work.projects set published=true,payment_recorded_at=now() where code='P014'");
    await as(id(1), () => value('select api.set_document_audience($1,true,1)', [doc]));
    assert.equal((await as(id(5), () => value('select api.file_descriptor($1)', [doc]))).verified, true);
    await as(id(5), () => value("select api.acknowledge_document($1,'Synthetic client')", [doc]));
    const acknowledgement = await value("select detail from audit.events where entity_id=$1 and action='document.acknowledged'", [doc]);
    assert.equal(acknowledgement.sha256, 'b'.repeat(64)); assert.equal(acknowledgement.revision, 0);
    for (const who of [3, 4, 6, 7, 9]) await as(id(who), () => assert.rejects(() => value('select api.file_descriptor($1)', [doc]), /not available/));
    await db.query("update org.people set status='suspended' where id=$1", [id(2)]);
    await as(id(2), () => assert.rejects(() => value('select api.file_upload_target($1)', [first]), /not available/));
    await db.exec('set role anon');
    await assert.rejects(() => value('select api.document_page()'), /permission denied/);
    await db.exec('reset role');
    assert.equal(await value('select ok from audit.verify()'), true);
  } finally { await db.close(); }
});

test('field photos bind owner, project and report, require storage evidence, and replay exactly', async () => {
  const { db, as, value } = await database();
  try {
    const report = randomUUID(), photo = randomUUID(), sha = 'b'.repeat(64);
    const begin = (who, upload = photo, project = 'P014') => as(who, () => value("select api.begin_file_upload($1,'field',$2,'photo.jpg','image/jpeg',32,$3,$4)", [upload, report, sha, project]));
    for (const who of [3, 4, 5, 9]) await assert.rejects(() => begin(id(who)), /cannot submit photos/);
    await begin(id(2));
    await assert.rejects(() => begin(id(2), photo, 'P022'), /cannot submit photos/);
    const target = await as(id(2), () => value('select api.file_upload_target($1)', [photo]));
    const body = { note: 'Synthetic field note', attachments: [{ id: photo, key: target.key, sha256: sha, name: 'photo.jpg', size: 32 }] };
    const sync = (who, record = report, content = body) => as(who, () => value("select api.sync_field_report($1,'P014',$2,'2026-11-01T12:00:00Z')", [record, content]));
    await assert.rejects(() => sync(id(2)), /not verified/);
    await db.exec('set role service_role'); await value('select api.verify_file_upload($1,$2,32)', [photo, sha]); await db.exec('reset role');
    await assert.rejects(() => sync(id(2), randomUUID()), /not verified/);
    await assert.rejects(() => sync(id(10)), /not verified/);
    await assert.rejects(() => sync(id(2), report, { ...body, attachments: [...body.attachments, ...body.attachments] }), /not verified/);
    await assert.rejects(() => sync(id(2), report, { ...body, attachments: [{ ...body.attachments[0], key: 'photos/other.jpg' }] }), /not verified/);
    assert.equal(await sync(id(2)), 'created'); assert.equal(await sync(id(2)), 'duplicate');
    assert.equal((await as(id(2), () => value('select api.field_report_page()'))).items.length, 1);
    assert.equal((await as(id(1), () => value('select api.field_report_page()'))).items.length, 1);
    for (const who of [3, 4, 5, 6, 7, 9, 10]) assert.equal((await as(id(who), () => value('select api.field_report_page()'))).items.length, 0);
    await assert.rejects(() => sync(id(2), report, { ...body, note: 'Changed' }), /different content/);
    assert.equal((await as(id(2), () => value("select api.file_descriptor($1,'field')", [photo]))).key, target.key);
    assert.equal((await as(id(1), () => value("select api.file_descriptor($1,'field')", [photo]))).verified, true);
    for (const who of [3, 4, 5, 9, 10]) await as(id(who), () => assert.rejects(() => value("select api.file_descriptor($1,'field')", [photo]), /not available/));
    await assert.rejects(() => begin(id(2), randomUUID()), /synced report/);
    await db.query("update work.project_members set expires_at=now()-interval '1 second' where person_id=$1", [id(2)]);
    await assert.rejects(() => begin(id(2)), /cannot submit photos/);
    const otherReport = randomUUID();
    for (let n = 0; n < 6; n++) await as(id(10), () => value("select api.begin_file_upload($1,'field',$2,'photo.jpg','image/jpeg',32,$3,'P014')", [randomUUID(), otherReport, sha]));
    await as(id(10), () => assert.rejects(() => value("select api.begin_file_upload($1,'field',$2,'photo.jpg','image/jpeg',32,$3,'P014')", [randomUUID(), otherReport, sha]), /six photos/));
    assert.equal(await value('select ok from audit.verify()'), true);
  } finally { await db.close(); }
});

test('document pages search past the initial snapshot without leaking across scopes', async () => {
  const { db, as, value } = await database();
  try {
    await db.query(`insert into docs.files(division,project,doc_no,title,created_by)
      select 'ENG','P014','SYN-'||n,'Synthetic document '||n,$1 from generate_series(1,55) n`, [id(2)]);
    const page1 = await as(id(2), () => value('select api.document_page()'));
    const page2 = await as(id(2), () => value("select api.document_page('','all',null,50)"));
    assert.equal(page1.items.length, 50); assert.equal(page1.has_more, true);
    assert.equal(page2.items.length, 5); assert.equal(page2.has_more, false);
    assert.equal(new Set([...page1.items, ...page2.items].map(d => d.id)).size, 55);
    const title = page2.items[0].title;
    assert.ok((await as(id(2), () => value('select api.document_page($1)', [title]))).items.some(d => d.title === title));
    for (const who of [3, 4, 5, 6, 7, 9, 10]) assert.equal((await as(id(who), () => value('select api.document_page()'))).items.length, 0);
    assert.equal((await as(id(8), () => value('select api.document_page()'))).items.length, 50);
    assert.equal((await as(id(2), () => value("select api.document_page('','released')"))).items.length, 0);
    assert.equal((await as(id(2), () => value("select api.document_page('','all','AMG')"))).items.length, 0);
    await as(id(2), () => assert.rejects(() => value("select api.document_page('','all',null,-1)"), /Invalid document filters/));
  } finally { await db.close(); }
});
