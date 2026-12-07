import test from 'node:test';
import assert from 'node:assert/strict';
import { importTypeScript } from './helpers/typescript.mjs';
import { hasPrivateCredential } from '../infrastructure/scripts/credential-content.mjs';

test('Supabase session bridge rejects signed-out, switched and mismatched queued identities', async () => {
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

test('credential detection rejects private keys but permits SDK parser labels', () => {
  assert.equal(hasPrivateCredential('const label = "-----BEGIN PRIVATE KEY-----";'),false);
  for (const newline of ['\n','\\n','\r\n']) {
    assert.equal(hasPrivateCredential('-----BEGIN PRIVATE KEY-----'+newline+'A'.repeat(64)),true);
    assert.equal(hasPrivateCredential('-----BEGIN RSA PRIVATE KEY-----'+newline+'B'.repeat(64)),true);
  }
  assert.equal(hasPrivateCredential('sb_secret_'+'x'.repeat(30)),true);
});
