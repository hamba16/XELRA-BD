import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';
import { importTypeScript } from './helpers/typescript.mjs';
import { hasPrivateCredential } from '../infrastructure/scripts/credential-content.mjs';

test('Auth0 maps only registered issuer, audience and subject to existing permissions', async () => {
  const { db, value, rows } = await database();
  const issuer = 'https://synthetic.uk.auth0.com/';
  const audience = 'synthetic-client';
  const claims = async (overrides = {}) => {
    await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ iss: issuer, aud: audience, sub: 'auth0|staff', iat: Math.floor(Date.now()/1000), ...overrides })]);
  };
  const as = async (overrides, fn) => {
    await claims(overrides);
    await db.exec('set role authenticated');
    try { return await fn(); } finally { await db.exec('reset role'); }
  };
  try {
    await db.query('insert into rbac.external_identities(issuer,audience,subject,person_id) values($1,$2,$3,$4)', [issuer,audience,'auth0|staff',id(2)]);
    await db.query('insert into rbac.external_identities(issuer,audience,subject,person_id) values($1,$2,$3,$4)', [issuer,audience,'auth0|peer',id(3)]);
    await as({}, async () => {
      assert.equal((await value('select api.profile()')).id, id(2));
      assert.equal(await value("select rbac.can('finance.manage')"), false);
      await assert.rejects(() => value('select count(*) from rbac.external_identities'), /permission denied/);
      await assert.rejects(() => db.query('insert into rbac.external_identities values($1,$2,$3,$4,now())',[issuer,audience,'evil',id(1)]), /permission denied/);
    });
    for (const overrides of [{sub:'auth0|unknown'}, {iss:'https://other.uk.auth0.com/'}, {aud:'other-client'}, {sub:id(1)}]) {
      await as(overrides, async () => {
        assert.equal(await value('select rbac.actor_id()'), null);
        await assert.rejects(() => value("select api.create_ticket('Denied','Synthetic','Access')"), /active|profile|access/i);
      });
    }
    await as({aud:[audience,'other']}, async () => assert.equal(await value('select rbac.actor_id()'),id(2)));
    const request = await as({}, () => value("select api.submit_request('expense','ENG',80000,'{\"title\":\"Synthetic Auth0 claim\"}')"));
    await as({sub:'auth0|peer'}, () => assert.rejects(() => value('select api.request_detail($1)',[request]), /not available|cannot|access/i));
    await as({}, async () => {
      const report = '20000000-0000-4000-8000-000000000001';
      await db.query("select api.sync_field_report($1,'P014','{\"title\":\"Synthetic Auth0 report\",\"attachments\":[]}'::jsonb,now())",[report]);
      assert.equal(await value('select person_id from hr.field_reports where client_id=$1',[report]),id(2));
    });
    assert.equal(await value("select actor from audit.events where action='approval.submit' order by seq desc limit 1"),id(2));
    await db.query("update org.people set status='suspended' where id=$1",[id(2)]);
    await as({}, () => assert.rejects(() => value("select api.create_ticket('Denied','Synthetic','Access')"), /active|profile|access/i));
    await db.query("update org.people set status='active' where id=$1",[id(2)]);
    await db.query('insert into rbac.session_revocations(person_id,revoked_before,created_by) values($1,now(),$2)',[id(2),id(1)]);
    await as({iat:1}, () => assert.rejects(() => value("select api.create_ticket('Denied','Synthetic','Access')"), /active|profile|access/i));
    // No application-owned function/policy/view/default may keep UUID-casting an Auth0 subject.
    const remaining = await rows(`select n.nspname,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname in ('org','rbac','work','docs','hr','fin','payroll','approvals','audit','api','notifications','private')
      and p.prokind='f' and p.oid<>'rbac.actor_id()'::regprocedure and position('auth.uid()' in pg_get_functiondef(p.oid))>0`);
    assert.deepEqual(remaining, []);
  } finally { await db.close(); }
});

test('token bridge denies signed-out, switched and mismatched queued identities', async () => {
  const { bindAuthSession, authToken, authLogout, tokenForProfile } = await importTypeScript('apps/web/src/auth-session.ts');
  await assert.rejects(authToken, /Sign in/);
  let finish;
  let loggedOut = false;
  const release = bindAuthSession({ token: () => new Promise(resolve => { finish = resolve; }), logout: async () => {} });
  const pending = authToken();
  release();
  finish('old-token');
  await assert.rejects(() => pending, /changed/);
  bindAuthSession({ token: async () => 'new-token', logout: async () => { loggedOut = true; } });
  assert.equal(await tokenForProfile('person-a', authToken, async jwt => { assert.equal(jwt,'new-token'); return {id:'person-a'}; }), 'new-token');
  await assert.rejects(() => tokenForProfile('person-b',authToken,async () => ({id:'person-a'})), /local copy was kept/);
  await assert.rejects(() => tokenForProfile('person-a',authToken,async () => { await authLogout(); return {id:'person-a'}; }), /local copy was kept/);
  assert.equal(loggedOut,true);
  await assert.rejects(authToken,/Sign in/);
});

test('credential detection rejects PEM material but permits SDK parser labels', () => {
  assert.equal(hasPrivateCredential('const label = "-----BEGIN PRIVATE KEY-----";'),false);
  for (const newline of ['\n','\\n','\r\n']) {
    assert.equal(hasPrivateCredential('-----BEGIN PRIVATE KEY-----'+newline+'A'.repeat(64)),true);
    assert.equal(hasPrivateCredential('-----BEGIN RSA PRIVATE KEY-----'+newline+'B'.repeat(64)),true);
  }
  assert.equal(hasPrivateCredential('sb_secret_'+'x'.repeat(30)),true);
});
