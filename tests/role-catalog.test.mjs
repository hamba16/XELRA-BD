import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importTypeScript } from './helpers/typescript.mjs';
import { database } from './helpers/database.mjs';

const catalogue = await importTypeScript('apps/web/src/role-catalog.ts');
const { roleDefinitions, rolePersonas, referenceProfiles } = catalogue;
const samples = JSON.parse(readFileSync('apps/web/src/dev/sample-profiles.json', 'utf8'));

test('reference roles and scopes match the effective seed after every migration', async () => {
  const { db, rows } = await database();
  try {
    const roles = await rows('select code,name from rbac.roles order by code');
    assert.deepEqual(
      roleDefinitions.map(({ code, name }) => ({ code, name })).sort((a, b) => a.code.localeCompare(b.code)),
      roles,
    );
    const expected = await rows('select role_code,perm,scope from rbac.role_perms order by role_code,perm');
    const actual = roleDefinitions.flatMap(role => role.permissions.map(permission => ({
      role_code: role.code, perm: permission.code, scope: permission.scope,
    }))).sort((a, b) => a.role_code.localeCompare(b.role_code) || a.perm.localeCompare(b.perm));
    assert.deepEqual(actual, expected);
    for (const role of roleDefinitions) {
      assert.equal(role.kind, 'implemented');
      assert.deepEqual(role.roleCodes, [role.code]);
      for (const permission of role.permissions) {
        const sql = readFileSync(permission.source, 'utf8');
        assert.ok(sql.includes(`'${role.code}','${permission.code}','${permission.scope}'`), `${role.code}/${permission.code} has a real migration source`);
      }
    }
  } finally {
    await db.close();
  }
});

test('reference workspaces contain labelled examples and no account or transport identity', () => {
  assert.equal(new Set(referenceProfiles.map(profile => profile.code)).size, referenceProfiles.length);
  assert.equal(new Set(referenceProfiles.map(profile => profile.sampleWorkspace.label)).size, referenceProfiles.length);
  const divisions = new Set(['ENG', 'AMG', 'COR']);
  const roles = new Set(roleDefinitions.map(role => role.code));
  for (const profile of referenceProfiles) {
    assert.ok(profile.purpose && profile.implementationBoundary);
    assert.ok(profile.responsibilities.length && profile.capabilityNotes.length);
    assert.ok(profile.divisions.every(division => divisions.has(division)));
    assert.ok(profile.roleCodes.every(role => roles.has(role)));
    assert.match(profile.sampleWorkspace.label, /^Sample /);
    assert.ok(profile.sampleWorkspace.assignments.length);
    assert.ok(profile.sampleWorkspace.documents.length);
    for (const assignment of profile.sampleWorkspace.assignments) {
      assert.match(assignment.title, /^Sample /);
      assert.ok(divisions.has(assignment.division));
      assert.deepEqual(assignment.roleCodes, profile.roleCodes);
    }
    for (const document of profile.sampleWorkspace.documents) {
      assert.match(document.title, /^Sample /);
      assert.ok(document.visibility);
    }
    assert.equal(profile.sampleWorkspace.metrics.find(metric => metric.label === 'Connected accounts').value, '0');
  }
  const serialized = JSON.stringify(referenceProfiles);
  assert.doesNotMatch(serialized, /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  assert.doesNotMatch(serialized, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  assert.doesNotMatch(serialized, /"(?:id|email|token|password|object_key|auth_user_id|person_id|access_token)":/);
  const source = readFileSync('apps/web/src/role-catalog.ts', 'utf8');
  assert.doesNotMatch(source, /^\s*import\s/m, 'the production reference catalogue has no auth, transport or dev imports');
  assert.doesNotMatch(source, /\b(?:fetch|createClient|localStorage|indexedDB|signInWith\w*)\b/);
});

test('job personas reuse seeded authority and legal remains explicitly unassigned', () => {
  const byCode = new Map(roleDefinitions.map(role => [role.code, role]));
  for (const persona of rolePersonas) {
    assert.ok(!byCode.has(persona.code), 'a job persona is not presented as a seeded role');
    const expected = persona.roleCodes.flatMap(code => byCode.get(code).permissions);
    assert.deepEqual(persona.permissions, expected);
  }
  for (const code of ['engineering_engineer', 'engineering_pro_consultant', 'engineering_team_lead', 'asset_manager', 'asset_analyst', 'asset_surveyor']) {
    const persona = rolePersonas.find(profile => profile.code === code);
    assert.equal(persona.kind, 'composed');
    assert.deepEqual(persona.roleCodes, ['staff']);
    assert.ok(persona.permissions.every(permission => permission.scope === 'own'));
  }
  const legal = rolePersonas.find(profile => profile.code === 'legal_consultant');
  assert.equal(legal.kind, 'planned');
  assert.equal(legal.principal, 'unassigned');
  assert.deepEqual(legal.permissions, []);
  assert.deepEqual(legal.roleCodes, []);
});

test('local profiles cover every seeded role without granting job-title authority', () => {
  const byCode = new Map(roleDefinitions.map(role => [role.code, role]));
  assert.equal(new Set(samples.map(profile => profile.id)).size, samples.length);
  assert.equal(new Set(samples.map(profile => profile.name)).size, samples.length);
  assert.deepEqual([...new Set(samples.flatMap(profile => profile.roleCodes))].sort(), [...byCode.keys()].sort());
  for (const sample of samples) {
    assert.match(sample.id, /^dev-/);
    assert.match(sample.name, /^Sample /);
    const expected = [...new Set(sample.roleCodes.flatMap(code => byCode.get(code).permissions.map(permission => permission.code)))].sort();
    assert.deepEqual([...sample.permissions].sort(), expected, sample.id);
  }
  assert.deepEqual(samples.find(profile => profile.id === 'dev-legal-consultant').permissions, []);
  for (const id of ['dev-asset-manager', 'dev-asset-analyst', 'dev-asset-surveyor']) {
    const sample = samples.find(profile => profile.id === id);
    assert.deepEqual(sample.divisions, ['AMG']);
    assert.deepEqual(sample.roleCodes, ['staff']);
  }
});
