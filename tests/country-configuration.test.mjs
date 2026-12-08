import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';

test('country configuration preserves scope, review history and private registration details', async t => {
  const { db, value, rows, as } = await database();
  const workspace = () => value('select api.country_workspace()');
  const primitive = (result, country = 'KE', code = 'vat') =>
    result.countries.find(item => item.code === country).primitives.find(item => item.code === code);
  const save = (version, enabled, configuration, source = 'https://example.test/reference', date = '2026-01-01') =>
    value('select api.save_country_primitive($1,$2,$3,$4,$5,$6,$7)',
      ['KE', 'vat', version, enabled, configuration, source, date]);
  const review = (version, action) =>
    value('select api.review_country_primitive($1,$2,$3,$4)', ['KE', 'vat', version, action]);
  try {
    const support = id(11);
    await db.query("insert into org.people(id,full_name,email,principal) values($1,'Synthetic Support','country-support@xelra.test','staff')", [support]);
    await db.query("insert into rbac.assignments(person_id,role_code,division) values($1,'platform_support','COR')", [support]);
    await t.test('one entity, three active regions, ten empty primitives and Uganda compatibility', async () => {
      await as(id(1), async () => {
        const result = await workspace();
        assert.deepEqual(result.entity, { id: 'dreniak-limited', name: 'Dreniak Limited' });
        assert.equal(result.can_manage, true);
        assert.equal(result.can_accept, true);
        assert.deepEqual(result.countries.map(country => country.code), ['UG', 'KE', 'GB']);
        assert.deepEqual(result.countries.map(country => country.default_currency), ['UGX', 'KES', 'GBP']);
        assert.deepEqual(result.countries.map(country => country.time_zone), ['Africa/Kampala', 'Africa/Nairobi', 'Europe/London']);
        for (const country of result.countries) {
          assert.equal(country.status, 'active');
          assert.deepEqual(country.registrations, {});
          assert.equal(country.primitives.length, 10);
          for (const item of country.primitives) {
            assert.equal(item.enabled, true);
            assert.deepEqual(item.configuration, {});
            assert.equal(item.source_url, null);
            assert.equal(item.verified_at, null);
            assert.equal(item.accepted_at, null);
          }
        }
      });
      assert.equal(await value("select count(*)::int from org.people where country_code='UG' and entity_id='dreniak-limited'"), 11);
      assert.equal(await value("select count(*)::int from work.projects where country_code='UG' and entity_id='dreniak-limited'"), 2);
      await assert.rejects(() => db.query("insert into org.entity values('second','Other entity')"), /check constraint/i);
      await assert.rejects(() => db.query("update org.country set status='opening' where code='KE'"), /check constraint/i);
    });

    await t.test('registration edits are versioned, bounded and private even in the audit stream', async () => {
      await as(id(4), async () => {
        const result = await value('select api.save_country_registration($1,$2,$3)',
          ['KE', 1, { company: 'SYNTHETIC-REGISTRATION', address: ' Synthetic address ', tax: '' }]);
        assert.equal(result.can_manage, true);
        assert.equal(result.can_accept, false);
        assert.deepEqual(result.countries[1].registrations, { company: 'SYNTHETIC-REGISTRATION', address: 'Synthetic address' });
        assert.equal(result.countries[1].version, 2);
        await assert.rejects(() => value("select api.save_country_registration('KE',1,'{}')"), /changed/i);
        await assert.rejects(() => value("select api.save_country_registration('KE',2,'{\"secret\":\"invalid\"}')"), /five registration fields/i);
        await assert.rejects(() => value("select api.save_country_registration('KE',2,'{\"company\":null}')"), /five registration fields/i);
      });
      for (const actor of [2, 5, 6, 7, 9, 10]) {
        await as(id(actor), async () => {
          const result = await workspace();
          assert.equal(result.can_manage, false);
          assert.equal(result.can_accept, false);
          assert.equal(result.countries[1].registrations, null);
          await assert.rejects(() => value("select api.save_country_registration('KE',2,'{}')"), /current Director or Admin/i);
          await assert.rejects(() => db.query('select registrations from org.country'), /permission denied/i);
          await assert.rejects(() => save(1, false, {}), /current Director or Admin/i);
        });
      }
      const audit = await value("select detail from audit.events where action='country.registration_saved'");
      assert.deepEqual(audit.changed_fields, ['address', 'company']);
      assert.match(audit.before_sha256, /^[a-f0-9]{64}$/);
      assert.match(audit.after_sha256, /^[a-f0-9]{64}$/);
      assert.notEqual(audit.before_sha256, audit.after_sha256);
      assert.doesNotMatch(JSON.stringify(audit), /SYNTHETIC-REGISTRATION|Synthetic address/);
    });

    await t.test('explicit manual review, Director acceptance, stale writes and material reset', async () => {
      const configuration = { basis: 'Synthetic source-review fixture; no statutory rate' };
      await as(id(4), async () => {
        await assert.rejects(() => review(1, 'verify'), /configure.*source evidence/i);
        let result = await save(1, true, configuration);
        assert.equal(primitive(result).version, 2);
        assert.equal(primitive(result).verified_at, null);
        assert.equal(primitive(result).accepted_at, null);
        await assert.rejects(() => save(1, true, configuration), /changed/i);
        await assert.rejects(() => review(2, 'accept'), /current Director/i);
        result = await review(2, 'verify');
        assert.ok(primitive(result).verified_at);
        assert.equal(primitive(result).version, 3);
        assert.equal(primitive(result).accepted_at, null);
      });
      await as(id(8), async () => {
        let result = await review(3, 'accept');
        const accepted = primitive(result);
        assert.equal(accepted.version, 4);
        assert.ok(accepted.accepted_at);
        // A replay with the current version is harmless and emits no duplicate event.
        result = await review(4, 'accept');
        assert.equal(primitive(result).version, 4);
        result = await save(4, false, configuration);
        const disabled = primitive(result);
        assert.equal(disabled.enabled, false);
        assert.deepEqual(disabled.configuration, configuration);
        assert.equal(disabled.verified_at, accepted.verified_at);
        assert.equal(disabled.accepted_at, accepted.accepted_at);
        assert.equal(disabled.source_url, accepted.source_url);
        await assert.rejects(() => review(5, 'verify'), /Enable and configure/i);
        result = await save(5, true, configuration);
        assert.equal(primitive(result).accepted_at, accepted.accepted_at);
        result = await save(6, true, { basis: 'Revised synthetic evidence' });
        assert.equal(primitive(result).version, 7);
        assert.equal(primitive(result).verified_at, null);
        assert.equal(primitive(result).accepted_at, null);
        await assert.rejects(() => review(7, 'accept'), /manual source verification/i);
      });
      const events = await rows("select action,detail from audit.events where entity_id='KE:vat' order by seq");
      assert.deepEqual(events.map(event => event.action), ['country.primitive_saved', 'country.primitive_verified',
        'country.primitive_accepted', 'country.primitive_toggled', 'country.primitive_toggled', 'country.primitive_saved']);
      assert.equal(events[0].detail.before.version, 1);
      assert.equal(events.at(-1).detail.after.version, 7);
      assert.ok(events[2].detail.after.accepted_at);
      assert.ok(events.at(-1).detail.before.accepted_at);
      assert.equal(events.at(-1).detail.after.accepted_at, null);
    });

    await t.test('provenance validation rejects unsafe URLs, future dates and oversized input', async () => {
      await as(id(1), async () => {
        for (const [source, date] of [
          ['http://example.test/source', '2026-01-01'], ['https://user:secret@example.test', '2026-01-01'],
          ['javascript:alert(1)', '2026-01-01'], ['https://example.test/source', null],
          [null, '2026-01-01'], ['https://example.test/source', '2999-01-01'],
        ]) await assert.rejects(() => save(7, true, {}, source, date), /HTTPS source/i);
        await assert.rejects(() => save(7, null, {}), /enabled state/i);
        await assert.rejects(() => save(7, true, []), /bounded configuration/i);
        await assert.rejects(() => save(7, true, { content: 'x'.repeat(17000) }), /bounded configuration/i);
        await assert.rejects(() => review(7, 'certify'), /verify or accept/i);
        const result = await save(7, true, {}, null, null);
        assert.equal(primitive(result).version, 8);
        assert.equal(primitive(result).source_url, null);
        await assert.rejects(() => review(8, 'verify'), /source evidence/i);
      });
    });

    await t.test('expired roles, suspended people and anonymous callers cannot bypass controls', async () => {
      await db.query("update rbac.assignments set valid_to=current_date-1 where person_id=$1", [id(4)]);
      await as(id(4), async () => {
        assert.equal((await workspace()).can_manage, false);
        await assert.rejects(() => save(8, false, {}, null, null), /current Director or Admin/i);
      });
      await db.query("update rbac.assignments set valid_to=null,valid_from=current_date+1 where person_id=$1", [id(4)]);
      await as(id(4), async () => assert.equal((await workspace()).can_manage, false));
      await db.query("update org.people set status='suspended' where id=$1", [id(1)]);
      await as(id(1), async () => {
        await assert.rejects(workspace, /active profile/i);
        await assert.rejects(() => save(8, false, {}, null, null), /current Director or Admin/i);
        await assert.rejects(() => value('select api.viewer_time_zone()'), /active profile/i);
        await assert.rejects(() => value("select api.save_viewer_time_zone('Europe/London')"), /active profile/i);
      });
      await db.query("update org.people set status='active',expires_at=now()-interval '1 minute' where id=$1", [id(1)]);
      await as(id(1), async () => await assert.rejects(workspace, /active profile/i));
      await db.query('update org.people set expires_at=null where id=$1', [id(1)]);
      await db.exec('set role anon');
      try {
        await assert.rejects(workspace, /permission denied/i);
        await assert.rejects(() => value('select api.viewer_time_zone()'), /permission denied/i);
        await assert.rejects(() => value("select api.save_viewer_time_zone('Europe/London')"), /permission denied/i);
      }
      finally { await db.exec('reset role'); }
      await as(id(1), async () => {
        await assert.rejects(() => db.query("update org.country_primitives set enabled=false"), /permission denied/i);
        await assert.rejects(() => db.query("insert into org.entity values('dreniak-limited','Dreniak Limited')"), /permission denied/i);
      });
    });

    await t.test('personal time zone changes only the active viewer and records the previous value', async () => {
      await as(id(2), async () => {
        assert.equal(await value('select api.viewer_time_zone()'), 'Africa/Kampala');
        assert.equal(await value("select api.save_viewer_time_zone('Europe/London')"), 'Europe/London');
        assert.equal(await value('select api.viewer_time_zone()'), 'Europe/London');
        assert.equal((await workspace()).viewer_time_zone, 'Europe/London');
        for (const zone of [null, '', 'Not/AZone', 'x'.repeat(101)]) {
          await assert.rejects(() => value('select api.save_viewer_time_zone($1)', [zone]), /valid time zone/i);
        }
        assert.equal(await value("select api.save_viewer_time_zone('Europe/London')"), 'Europe/London');
      });
      await as(id(3), async () => assert.equal(await value('select api.viewer_time_zone()'), 'Africa/Kampala'));
      const events = await rows("select actor,entity_id,detail from audit.events where action='person.time_zone_saved'");
      assert.equal(events.length, 1);
      assert.equal(events[0].actor, id(2));
      assert.equal(events[0].entity_id, id(2));
      assert.deepEqual(events[0].detail, { before: 'Africa/Kampala', after: 'Europe/London' });
    });

    await t.test('View as is read-only and every new table has the server guard', async () => {
      await db.query("update rbac.feature_switches set enabled=true where key='view_as'");
      await as(support, async () => {
        await value("select rbac.begin_impersonation($1,'Country settings inspection',30)", [id(2)]);
        assert.equal((await workspace()).can_manage, false);
        await assert.rejects(() => save(8, false, {}, null, null), /read-only while viewing as/i);
        await assert.rejects(() => review(8, 'verify'), /read-only while viewing as/i);
        await assert.rejects(() => value("select api.save_country_registration('KE',2,'{}')"), /read-only while viewing as/i);
        assert.equal(await value('select api.viewer_time_zone()'), 'Europe/London');
        await assert.rejects(() => value("select api.save_viewer_time_zone('UTC')"), /read-only while viewing as/i);
        await value('select rbac.end_impersonation()');
      });
      assert.equal(await value(`select count(*)::int from pg_class c join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='org' and c.relname in ('entity','country','country_primitives') and c.relrowsecurity and c.relforcerowsecurity
          and exists(select 1 from pg_trigger t where t.tgrelid=c.oid and t.tgname='view_as_write_guard')`), 3);
      assert.equal(await value('select ok from audit.verify()'), true);
    });
  } finally {
    await db.close();
  }
});
