import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { database, id } from './helpers/database.mjs';

test('Supabase Auth users require a protected mapping to inherit XELRA permissions', async () => {
  const { db, value } = await database();
  const issuer = 'https://projectref.supabase.co/auth/v1';
  const mappedUser = id(101);
  const unmappedUser = id(102);
  const asUser = async (userId, fn, tokenIssuer = issuer, subject = userId, claimOptions = {}) => {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [subject]);
    const claims = { iss: tokenIssuer, sub: subject, aud: 'authenticated', role: 'authenticated' };
    if (claimOptions.sessionId !== null &&
      Object.prototype.hasOwnProperty.call(claimOptions, 'sessionId')) {
      claims.session_id = claimOptions.sessionId;
    } else if (!Object.prototype.hasOwnProperty.call(claimOptions, 'sessionId')) {
      claims.session_id = id(9001);
    }
    await db.query("select set_config('request.jwt.claims',$1,false)", [
      JSON.stringify(claims),
    ]);
    await db.exec('set role authenticated');
    try { return await fn(); } finally { await db.exec('reset role'); }
  };

  try {
    await db.query('insert into auth.users(id) values($1),($2)', [mappedUser, unmappedUser]);
    assert.equal(await value("select to_regclass('rbac.external_identities')"), null);
    await db.query(
      'insert into rbac.supabase_identities(auth_user_id,person_id) values($1,$2)',
      [mappedUser, id(2)],
    );
    await assert.rejects(
      () => db.query('insert into rbac.supabase_identities(auth_user_id,person_id) values($1,$2)', [unmappedUser, id(2)]),
      /duplicate key value violates unique constraint/,
    );

    await asUser(mappedUser, async () => {
      assert.equal((await value('select api.profile()')).id, id(2));
      assert.equal(await value("select rbac.can('finance.manage')"), false);
      await assert.rejects(() => value('select count(*) from rbac.supabase_identities'), /permission denied/);
      await assert.rejects(
        () => db.query('insert into rbac.supabase_identities(auth_user_id,person_id) values($1,$2)', [unmappedUser, id(1)]),
        /permission denied/,
      );
    });

    await asUser(unmappedUser, async () => {
      assert.equal(await value('select api.profile()'), null);
      await assert.rejects(
        () => value("select api.create_ticket('Denied','Synthetic','Access')"),
        /active|profile|access/i,
      );
    });

    await asUser(
      id(103),
      async () => {
        assert.equal(await value('select rbac.actor_id()'), null);
        assert.equal(await value('select api.profile()'), null);
      },
      'https://legacy-provider.example/',
      'legacy|user',
    );

    assert.equal(
      await value(`select count(*)::int from pg_proc p
        join pg_namespace n on n.oid=p.pronamespace
        where n.nspname in ('org','rbac','work','docs','hr','fin','payroll','approvals','audit','api','ops','notifications','private')
          and p.prokind='f'
          and p.oid<>'rbac.actor_id()'::regprocedure
          and p.oid<>'rbac.real_actor_id()'::regprocedure
          and position('auth.uid()' in pg_get_functiondef(p.oid))>0`),
      0,
    );
    assert.equal(
      await value(`select count(*)::int from pg_policies
        where schemaname in ('org','rbac','work','docs','hr','fin','payroll','approvals','audit','api','ops','notifications','private','storage')
          and (position('auth.uid()' in coalesce(qual,''))>0
            or position('auth.uid()' in coalesce(with_check,''))>0)`),
      0,
    );
    assert.equal(
      await value(`select count(*)::int from pg_class c
        join pg_namespace n on n.oid=c.relnamespace
        where n.nspname in ('org','rbac','work','docs','hr','fin','payroll','approvals','audit','api','ops','notifications','private')
          and c.relkind='v' and position('auth.uid()' in pg_get_viewdef(c.oid,true))>0`),
      0,
    );
    assert.equal(
      await value(`select count(*)::int from pg_attrdef d
        join pg_class c on c.oid=d.adrelid
        join pg_namespace n on n.oid=c.relnamespace
        where n.nspname in ('org','rbac','work','docs','hr','fin','payroll','approvals','audit','api','ops','notifications','private')
          and position('auth.uid()' in pg_get_expr(d.adbin,d.adrelid))>0`),
      0,
    );
  } finally {
    await db.close();
  }
});

test('browser auth exposes invite-only Supabase passwords with recovery-only setup links', () => {
  const auth = readFileSync('apps/web/src/auth.tsx', 'utf8');
  const shell = readFileSync('apps/web/src/main.tsx', 'utf8');
  const settings = readFileSync('apps/web/src/WorkspaceSettings.tsx', 'utf8');
  const config = readFileSync('supabase/config.toml', 'utf8');
  assert.match(auth, /supabase\.auth\.signInWithPassword/);
  assert.match(auth, /supabase\.auth\.resetPasswordForEmail/);
  assert.match(auth, /supabase\.auth\.updateUser\(\{\s*password\s*\}\)/);
  assert.match(auth, /event === "PASSWORD_RECOVERY"/);
  assert.doesNotMatch(auth, /signInWithOtp|signInWithOAuth|signUp\s*\(/);
  assert.doesNotMatch(shell, /signInWithAzure|signInWithOAuth|auth0/i);
  assert.match(shell, /Set or reset password/);
  assert.match(shell, /Create your password/);
  assert.match(settings, /Email password setup\/reset link/);
  assert.doesNotMatch(shell, /Send sign-in link|sign-in link/);
  assert.match(config, /enable_signup = false/);
  assert.match(config, /minimum_password_length = 12/);
  assert.match(config, /secure_password_change = true/);
});
