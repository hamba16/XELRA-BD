import test from 'node:test';
import { allowedOrigin } from '../workers/edge/origins.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { uploadFile, digest } from '../workers/edge/uploads.mjs';
import { serveFile } from '../workers/edge/files.mjs';
import worker from '../workers/edge/index.mjs';
import { importTypeScript } from './helpers/typescript.mjs';
import { database, id } from './helpers/database.mjs';

const bytes = new TextEncoder().encode('%PDF-1.4\nSynthetic private report');
const upload = '20000000-0000-4000-8000-000000000001';
const sha256 = await digest(bytes);
function bucket() {
  const objects = new Map();
  return {
    objects, puts: 0,
    async put(key, body, options) {
      assert.deepEqual(options.onlyIf, { etagDoesNotMatch: '*' });
      assert.equal(await digest(body), options.sha256);
      if (objects.has(key)) return null;
      this.puts++; objects.set(key, { bytes: new Uint8Array(body), customMetadata: options.customMetadata, httpMetadata: options.httpMetadata });
      return { key };
    },
    async get(key) { const data = objects.get(key); return data ? { ...data, size: data.bytes.length, body: new Blob([data.bytes]).stream() } : null; },
    async head(key) { const data = objects.get(key); return data ? { ...data, size: data.bytes.length } : null; },
  };
}
const environment = () => ({ APP_ORIGIN: 'https://app.test', SUPABASE_URL: 'https://db.test', SUPABASE_PUBLISHABLE_KEY: 'public-test-key', SUPABASE_SECRET_KEY: 'private-test-key', DOCS: bucket() });
const target = { id: upload, purpose: 'document', key: `documents/ENG/P014/RPT/DOC/${upload}`, name: 'report.pdf', type: 'application/pdf', size: bytes.length, sha256 };
function bridge(t = target) {
  const calls = [];
  const fetcher = async (url, options) => {
    const name = url.split('/').at(-1); calls.push(name);
    if (name === 'file_upload_target') { assert.equal(options.headers.authorization, 'Bearer user-test-token'); assert.equal(options.headers.apikey, 'public-test-key'); return Response.json(t); }
    if (name === 'verify_file_upload') { assert.equal(options.headers.authorization, undefined); assert.equal(options.headers.apikey, 'private-test-key'); assert.deepEqual(JSON.parse(options.body), { p_upload: upload, p_sha256: t.sha256, p_size: t.size }); return Response.json(true); }
    if (name === 'file_descriptor') { assert.equal(options.headers.authorization, 'Bearer user-test-token'); return Response.json({ ...t, verified: true }); }
    throw Error('Unexpected RPC');
  };
  return { fetcher, calls };
}
const request = (body = bytes, headers = {}, method = 'PUT') => new Request(`https://files.test/uploads/${upload}`, {
  method, headers: { Origin: 'https://app.test', Authorization: 'Bearer user-test-token', 'Content-Type': 'application/pdf', ...headers },
  ...(['PUT', 'POST'].includes(method) ? { body } : {}),
});

test('Worker verifies bytes, forwards caller authority, attests privately and retries without overwrite', async () => {
  const env = environment(), { fetcher, calls } = bridge();
  const result = await uploadFile(request(), env, fetcher);
  assert.equal(result.status, 200); assert.equal((await result.json()).sha256, sha256);
  assert.deepEqual(calls, ['file_upload_target', 'file_upload_target', 'verify_file_upload']);
  assert.equal(result.headers.get('access-control-allow-origin'), env.APP_ORIGIN);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  assert.equal((await uploadFile(request(), env, fetcher)).status, 200); assert.equal(env.DOCS.puts, 1);
  const download = await serveFile(new Request(`https://files.test/files/${upload}`, { headers: { Origin: env.APP_ORIGIN, Authorization: 'Bearer user-test-token' } }), env, fetcher);
  assert.equal(download.status, 200); assert.equal(await download.text(), new TextDecoder().decode(bytes));
  assert.equal(download.headers.get('content-disposition'), "attachment; filename*=UTF-8''report.pdf");
  assert.equal(download.headers.get('access-control-expose-headers'), 'Content-Disposition');
  assert.match(download.headers.get('content-security-policy'), /sandbox/);
  const head = await serveFile(new Request(`https://files.test/files/${upload}`, { method: 'HEAD', headers: { Authorization: 'Bearer user-test-token' } }), env, fetcher);
  assert.equal(head.status, 200); assert.equal(await head.text(), '');
  assert.equal((await worker.fetch(new Request('https://files.test/unknown'), env)).status, 404);
});

test('Worker rejects origins, methods, bad keys, size, type, signatures, and unverified storage', async () => {
  const env = environment(), { fetcher, calls } = bridge();
  assert.equal((await uploadFile(request(bytes, { Origin: 'https://evil.test' }), env, fetcher)).status, 403);
  assert.equal((await uploadFile(request(bytes, { Authorization: '' }), env, fetcher)).status, 401);
  assert.equal((await uploadFile(request(bytes, {}, 'POST'), env, fetcher)).status, 405);
  assert.equal(calls.length, 0);
  assert.equal((await uploadFile(request(null, {}, 'OPTIONS'), env, fetcher)).status, 204);
  assert.equal((await uploadFile(request(bytes, { 'Content-Length': '999' }), env, fetcher)).status, 400);
  assert.equal((await uploadFile(request(bytes, { 'Content-Type': 'text/html' }), env, fetcher)).status, 400);
  assert.equal((await uploadFile(request(new Uint8Array(bytes.length + 1)), env, fetcher)).status, 400);
  assert.equal((await uploadFile(request(bytes.slice(1)), env, fetcher)).status, 400);
  assert.equal((await uploadFile(request(new Uint8Array(bytes.length)), env, fetcher)).status, 422);
  for (const key of ['documents/../secret', 'photos/unrelated', 'documents/%2e%2e/secret', 'documents/a\\b', 'documents//file'])
    assert.equal((await uploadFile(request(), env, bridge({ ...target, key }).fetcher)).status, 403);
  const disguised = new TextEncoder().encode('<html>malicious</html>');
  assert.equal((await uploadFile(request(disguised), env, bridge({ ...target, size: disguised.length, sha256: await digest(disguised) }).fetcher)).status, 422);
  assert.equal(env.DOCS.puts, 0);
  env.DOCS.objects.set(target.key, { bytes: new Uint8Array(bytes.length), customMetadata: { upload, sha256 }, httpMetadata: {} });
  assert.equal((await uploadFile(request(), env, fetcher)).status, 503);
  assert.ok(!calls.includes('verify_file_upload'));
});

test('revocation and failed attestation never report delivery success; lost replies can retry', async () => {
  const env = environment(); let calls = 0;
  const base = bridge();
  const revoked = async (url, options) => {
    if (url.endsWith('file_upload_target') && ++calls === 2) return new Response('', { status: 403 });
    return base.fetcher(url, options);
  };
  assert.equal((await uploadFile(request(), env, revoked)).status, 403);
  assert.ok(!base.calls.includes('verify_file_upload'));
  const failing = async (url, options) => url.endsWith('verify_file_upload') ? new Response('', { status: 503 }) : base.fetcher(url, options);
  assert.equal((await uploadFile(request(), env, failing)).status, 503);
  assert.equal((await uploadFile(request(), env, base.fetcher)).status, 200);
  assert.equal(env.DOCS.puts, 1);
});

test('actual migrations plus client transport and Worker complete document and field delivery with lost replies', async () => {
  const { db, as, value } = await database();
  const { createFileDelivery } = await importTypeScript('apps/web/src/file-delivery.ts');
  const { sendFieldJob } = await importTypeScript('apps/web/src/field-attachments.ts');
  const env = environment(); let loseReply = true;
  try {
    const rpc = (name, args) => {
      const signatures = {
        begin_file_upload: ['p_upload','p_purpose','p_record','p_name','p_type','p_size','p_sha256','p_project','p_expected'],
        file_upload_target: ['p_upload'], commit_document_upload: ['p_upload'],
        file_descriptor: ['p_id','p_kind'], sync_field_report: ['p_client','p_project','p_body','p_captured'],
      };
      const keys = signatures[name]; assert.ok(keys, name);
      return as(id(2), () => value(`select api.${name}(${keys.map((_, i) => '$' + (i + 1)).join(',')})`, keys.map(k => args[k] ?? null)));
    };
    const postgrest = async (url, options) => {
      const args = JSON.parse(options.body), name = url.split('/').at(-1);
      try {
        if (name === 'verify_file_upload') {
          assert.equal(options.headers.apikey, env.SUPABASE_SECRET_KEY);
          await db.exec('set role service_role');
          try { return Response.json(await value('select api.verify_file_upload($1,$2,$3)', [args.p_upload, args.p_sha256, args.p_size])); }
          finally { await db.exec('reset role'); }
        }
        assert.equal(options.headers.authorization, 'Bearer user-test-token');
        return Response.json(await rpc(name, args));
      } catch { return new Response('', { status: 403 }); }
    };
    const transport = createFileDelivery({ origin: 'https://files.test', token: async () => 'user-test-token', rpc,
      fetcher: async (url, options) => {
        const result = await uploadFile(new Request(url, { ...options, headers: { ...options.headers, Origin: env.APP_ORIGIN } }), env, postgrest);
        if (loseReply && result.ok) { loseReply = false; throw Error('Synthetic lost reply'); }
        return result;
      } });
    const doc = await as(id(2), () => value("select api.create_document('ENG','P014','RPT','Verified transport')"));
    const file = { id: randomUUID(), name: 'report.pdf', type: 'application/pdf', size: bytes.length, sha256, blob: new Blob([bytes]), createdAt: 0 };
    let wrongProfileCalls = 0;
    const wrongProfile = createFileDelivery({ origin: 'https://files.test', token: async () => { throw Error('Wrong signed-in profile'); }, rpc: async () => { wrongProfileCalls++; }, fetcher: async () => { wrongProfileCalls++; } });
    await assert.rejects(() => wrongProfile.upload(file, { purpose: 'document', record: doc }), /Wrong signed-in profile/);
    assert.equal(wrongProfileCalls, 0, 'identity must be checked before reserving or sending any bytes');
    await assert.rejects(() => transport.upload(file, { purpose: 'document', record: doc }), /lost reply/);
    assert.equal(await value('select upload_id from docs.files where id=$1', [doc]), null);
    await transport.upload(file, { purpose: 'document', record: doc });
    assert.equal(env.DOCS.puts, 1);
    assert.equal(await value('select upload_id from docs.files where id=$1', [doc]), file.id);
    const response = await serveFile(new Request(`https://files.test/files/${doc}`, { headers: { Authorization: 'Bearer user-test-token' } }), env, postgrest);
    assert.equal(await response.text(), new TextDecoder().decode(bytes));
    const photoBytes = new Uint8Array([255,216,255,224,1,2,3]);
    const photo = { ...file, id: randomUUID(), name: 'photo.jpg', type: 'image/jpeg', size: photoBytes.length, sha256: await digest(photoBytes), blob: new Blob([photoBytes]) };
    const report = randomUUID(), payload = { p_client: report, p_project: 'P014', p_body: { note: 'Field evidence' }, p_captured: '2026-11-28T12:00:00Z', local_photos: [photo] };
    const job = { id: report, kind: 'field_report', payload, createdAt: 0, attempts: 0 };
    const fieldTransport = { upload: (file, context) => transport.upload(file, { purpose: 'field', record: context.report, project: context.project }) };
    const sync = args => rpc('sync_field_report', args);
    assert.equal(await sendFieldJob(job, fieldTransport, sync), 'created');
    assert.equal(await sendFieldJob(job, fieldTransport, sync), 'duplicate');
    assert.equal(env.DOCS.puts, 2);
    assert.equal(await value('select count(*)::int from hr.field_reports'), 1);
    const deliveredPhoto = await serveFile(new Request(`https://files.test/files/field/${photo.id}`, { headers: { Authorization: 'Bearer user-test-token' } }), env, postgrest);
    assert.equal(deliveredPhoto.status, 200);
    assert.deepEqual(new Uint8Array(await deliveredPhoto.arrayBuffer()), photoBytes);
    assert.equal(await value('select ok from audit.verify()'), true);
  } finally { await db.close(); }
});


test('additional production origins remain exact and reject wildcard or malformed configuration', async () => {
  const env = { APP_ORIGIN: 'https://primary.test', ADDITIONAL_APP_ORIGINS: '["https://secondary.test"]' };
  assert.equal(allowedOrigin('https://primary.test',env),true);
  assert.equal(allowedOrigin('https://secondary.test',env),true);
  for (const origin of ['https://secondary.test.evil.test','null','http://secondary.test',null])
    assert.equal(allowedOrigin(origin,env),false);
  assert.equal(allowedOrigin('https://secondary.test',{...env,ADDITIONAL_APP_ORIGINS:'*'}),false);
  const response = await serveFile(new Request('https://files.test/files/10000000-0000-4000-8000-000000000001', {
    method:'OPTIONS', headers:{ Origin:'https://secondary.test' },
  }),env);
  assert.equal(response.status,204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://secondary.test');
});
