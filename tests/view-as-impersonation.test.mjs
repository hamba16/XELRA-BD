import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';

test('View as role lock, session claims, target scope and write guard', async () => {
  const { db, value, as } = await database();
  const support = id(11);
  const target = id(2);
  const secondSession = id(9002);
  const firstSession = id(9001);
  let expiringSession;

  try {
    await db.query(
      "insert into org.people(id,full_name,email,principal) values($1,$2,$3,'staff')",
      [support, 'Synthetic Platform Support', 'platform-support@xelra.test'],
    );
    await db.query("insert into auth.users(id) values($1) on conflict do nothing", [support]);
    await db.query(
      "insert into rbac.supabase_identities(auth_user_id,person_id) values($1,$2) on conflict(auth_user_id) do update set person_id=excluded.person_id",
      [support, support],
    );
    await db.query(
      "insert into rbac.assignments(person_id,role_code,division) values($1,'platform_support','COR')",
      [support],
    );

    await as(id(4), async () =>
      await assert.rejects(
        () => db.query("insert into rbac.assignments(person_id,role_code,division) values($1,'platform_support','COR')", [id(4)]),
        /42501|platform_support|permission denied/i,
      ),
    );
    await as(id(4), async () =>
      await assert.rejects(
        () => db.query("insert into rbac.role_perms(role_code,perm,scope) values('staff','impersonation.start','all')"),
        /42501|impersonation permissions|permission denied/i,
      ),
    );
    await as(id(4), async () =>
      assert.rejects(
        () => value("select rbac.begin_impersonation($1,'Local inspection reason',30)", [target]),
        /42501|not allowed|disabled/i,
      ),
    );

    await db.query("update rbac.feature_switches set enabled=true where key='view_as'");

    await as(support, async () => {
      assert.rejects(
        () => value("select rbac.begin_impersonation($1,'Local inspection reason',30)", [target]),
        /session_id|claim/i,
      );
    }, { sessionId: null });

    await as(support, async () => {
      assert.rejects(
        () => value("select rbac.begin_impersonation($1,'Local inspection reason',30)", [target]),
        /session_id|claim/i,
      );
    }, { sessionId: 'not-a-uuid' });

    await as(support, async () => {
      const session = await value(
        "select rbac.begin_impersonation($1,'Local inspection reason',30)",
        [target],
      );
      assert.ok(session);
      assert.equal(await value("select rbac.actor_id()"), target);
      assert.equal(await value("select rbac.real_actor_id()"), support);
      const status = await value("select rbac.impersonation_status()");
      assert.equal(status.active, true);
      assert.equal(status.target_person_id, target);

      await assert.rejects(
        () => value("select rbac.begin_impersonation($1,'Another inspection reason',30)", [id(3)]),
        /End the current View as session/i,
      );
      await assert.rejects(
        () => value("select api.submit_request('leave','ENG',null,'{\"title\":\"Blocked\",\"starts\":\"2026-12-01\",\"ends\":\"2026-12-02\"}')"),
        /read-only while viewing as another user|42501|permission denied/i,
      );
      await assert.rejects(
        () => db.query("insert into work.records(module,division,title,created_by) values('test','ENG','Blocked',$1)", [target]),
        /read-only while viewing as another user|42501|permission denied/i,
      );

      await value("select rbac.end_impersonation()");
      assert.equal(await value("select rbac.actor_id()"), support);
    }, { sessionId: firstSession });

    await as(support, async () => {
      const session = await value(
        "select rbac.begin_impersonation($1,'Expiry inspection reason',30)",
        [target],
      );
      assert.ok(session);
      expiringSession = session;
    }, { sessionId: firstSession });
    await db.query(
      "update rbac.impersonation_sessions set expires_at=now()-interval '1 second' where id=$1",
      [expiringSession],
    );
    await as(support, async () => {
      assert.equal(await value("select rbac.actor_id()"), support);
    }, { sessionId: firstSession });

    await as(support, async () => {
      await assert.rejects(
        () => value("select rbac.begin_impersonation($1,'Denied finance target',30)", [id(6)]),
        /denied|role/i,
      );
      await value("select rbac.begin_impersonation($1,'Temporary grant target',30)", [target]);
      await value("select rbac.end_impersonation()");
    }, { sessionId: firstSession });

    await db.query(
      "insert into rbac.grants(person_id,perm,scope,division,expires_at) values($1,'payroll.read','all','COR',now()+interval '1 day')",
      [target],
    );
    await as(support, async () =>
      assert.rejects(
        () => value("select rbac.begin_impersonation($1,'Sensitive target reason',30)", [target]),
        /sensitive permission/i,
      ),
    );

    await as(support, async () => {
      assert.equal(await value("select rbac.actor_id()"), support);
      assert.equal(await value("select rbac.real_actor_id()"), support);
    }, { sessionId: secondSession });

    const auditActor = await value(
      "select actor::text from audit.events where action='impersonation_started' order by seq desc limit 1",
    );
    assert.equal(auditActor, support);
    const auditTarget = await value(
      "select detail->>'target_person_id' from audit.events where action='impersonation_started' order by seq desc limit 1",
    );
    assert.equal(auditTarget, target);
    assert.equal(await value("select ok from audit.verify()"), true);
    const unguarded = await value(`
      select count(*)::int
      from pg_class c
      join pg_namespace n on n.oid=c.relnamespace
      where c.relkind='r'
        and c.relforcerowsecurity
        and n.nspname in ('org','rbac','hr','fin','approvals','audit','docs','payroll','work','notifications','private')
        and not (n.nspname='rbac' and c.relname='impersonation_sessions')
        and not (n.nspname='audit' and c.relname='events')
        and not exists (
          select 1 from pg_trigger t
          where t.tgrelid=c.oid and not t.tgisinternal and t.tgname='view_as_write_guard'
        )
    `);
    assert.equal(unguarded, 0);
  } finally {
    await db.close();
  }
});

