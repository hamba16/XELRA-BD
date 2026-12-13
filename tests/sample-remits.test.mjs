import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importTypeScript } from './helpers/typescript.mjs';

const { createSampleBackend } = await importTypeScript('apps/web/src/dev/samples.ts');
const profiles = JSON.parse(readFileSync('apps/web/src/dev/sample-profiles.json', 'utf8'));

test('director, adviser and planned legal samples retain their existing read and write boundaries', async () => {
  const cases = [
    ['dev-central-director', ['central_director'], ['P014', 'P022'], 14, 7],
    ['dev-engineering-director', ['director_eng'], ['P014'], 8, 0],
    ['dev-engineering-pro-consultant', ['staff'], [], 3, 0],
    ['dev-legal-consultant', [], [], 3, 0],
  ];
  for (const [id, roles, projects, documentCount, assetCount] of cases) {
    const profile = profiles.find(item => item.id === id);
    const backend = createSampleBackend(profile);
    const snapshot = await backend.load();
    assert.deepEqual(profile.roleCodes, roles);
    assert.deepEqual(snapshot.profile, profile);
    assert.deepEqual(snapshot.projects.map(project => project.code), projects);
    assert.equal(snapshot.documents.length, documentCount);
    assert.equal((await backend.rpc('register_page', { p_module: 'portfolio' })).length, assetCount);
    if (!profile.permissions.includes('projects.manage')) {
      await assert.rejects(backend.rpc('save_project', { p_code: 'P014' }), /not assigned/);
      await assert.rejects(backend.rpc('people_workspace', { p_person: 'sample-engineer' }), /not assigned/);
      assert.equal(snapshot.requests.some(request => request.can_decide), false);
      assert.ok(snapshot.documents.every(document => !document.can_manage && !document.can_release));
    }
    if (id === 'dev-legal-consultant') {
      assert.deepEqual(profile.permissions, []);
      await assert.rejects(backend.rpc('create_document', { p_title: 'Unauthorised draft' }), /cannot create/);
    }
    if (id === 'dev-engineering-pro-consultant') {
      assert.deepEqual([...profile.permissions].sort(), ['checklists.read', 'documents.create', 'hr.read', 'leave.read']);
    }
  }
});
