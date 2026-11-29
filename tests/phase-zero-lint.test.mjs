import test from 'node:test';
import assert from 'node:assert/strict';
import { database, id } from './helpers/database.mjs';

test('stable audit verification sees completed writes and preserves role and tamper checks', async () => {
  const { db, as, value } = await database();
  try {
    await as(id(2), () => value("select api.create_ticket('Audit fixture','Synthetic verification','Access')"));
    const result = await as(id(1), () => value('select api.verify_audit()'));
    assert.equal(result.ok, true);
    assert.ok(result.checked > 0);
    assert.deepEqual(await as(id(4), () => value('select api.verify_audit()')), result);
    await as(id(2), () => assert.rejects(() => value('select api.verify_audit()'), /cannot verify/));
    await as(id(5), () => assert.rejects(() => value('select api.verify_audit()'), /cannot verify/));
    // Disposable tamper fixture only: production audit rows remain immutable.
    await db.exec('alter table audit.events disable trigger user');
    await db.exec("update audit.events set hash='tampered' where seq=(select min(seq) from audit.events)");
    await db.exec('alter table audit.events enable trigger user');
    assert.equal((await as(id(1), () => value('select api.verify_audit()'))).ok, false);
  } finally {
    await db.close();
  }
});
