import assert from 'node:assert/strict';
import test from 'node:test';
import { importTypeScript } from './helpers/typescript.mjs';

const { regionBackend } = await importTypeScript('apps/web/src/country-backend.ts');
const { formatViewerDate } = await importTypeScript('apps/web/src/CountryContext.tsx');

test('region adapter scopes only implemented reads and never supplies country to a write', async () => {
  const calls = [];
  const backend = {
    load: async country => { calls.push(['load', country]); return { region: country }; },
    rpc: async (name, args) => { calls.push([name, args]); return { name, args }; },
    signOut: async () => { calls.push(['signOut']); },
  };
  const scoped = regionBackend(backend, 'KE');
  for (const name of ['register_page', 'financial_page', 'dashboard', 'document_library', 'document_facets']) {
    const args = { p_offset: 50, p_country: 'GB' };
    assert.deepEqual(await scoped.rpc(name, args), { name: `regional_${name}`, args: { p_offset: 50, p_country: 'KE' } });
    assert.equal(args.p_country, 'GB');
  }
  for (const name of ['save_project', 'submit_financial_record', 'assign_country', 'people_workspace', 'request_page', 'verify_audit']) {
    const args = { p_id: 'record', p_country: 'GB' };
    assert.deepEqual(await scoped.rpc(name, args), { name, args });
  }
  assert.deepEqual(await scoped.load(), { region: 'KE' });
  await scoped.signOut();
  assert.deepEqual(calls.slice(-2), [['load', 'KE'], ['signOut']]);
  assert.equal((await regionBackend(backend).rpc('dashboard', {})).args.p_country, null);
});

test('viewer dates use the selected zone and keep date-only business days intact', () => {
  assert.match(formatViewerDate('2026-07-01T23:30:00Z', 'Europe/London'), /2 Jul 2026.*00:30.*BST/);
  assert.match(formatViewerDate('2026-01-01T23:30:00Z', 'Europe/London'), /1 Jan 2026.*23:30.*GMT/);
  assert.match(formatViewerDate('2026-01-01T23:30:00Z', 'Africa/Nairobi'), /2 Jan 2026.*02:30/);
  assert.equal(formatViewerDate('2026-01-01', 'Pacific/Honolulu'), '1 Jan 2026');
  assert.equal(formatViewerDate('unavailable', 'Europe/London'), 'unavailable');
});
