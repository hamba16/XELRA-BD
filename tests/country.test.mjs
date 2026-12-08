import assert from 'node:assert/strict';
import test from 'node:test';
import { importTypeScript } from './helpers/typescript.mjs';

const country = await importTypeScript('apps/web/src/country.ts');
const primitive = (overrides = {}) => ({ code: 'vat', enabled: true, configuration: {}, source_url: null, source_date: null, verified_at: null, accepted_at: null, version: 1, ...overrides });

test('all three regions have equal metadata, and unknown assignments never become Uganda', () => {
  assert.deepEqual(Object.keys(country.COUNTRY_META), ['UG', 'KE', 'GB']);
  assert.deepEqual(Object.values(country.COUNTRY_META).map(item => item.currency), ['UGX', 'KES', 'GBP']);
  for (const value of ['', 'UK', 'US', 'ug', 'toString', 0]) {
    assert.equal(country.isCountryCode(value), false);
    assert.equal(country.matchesRegion(value, 'UG'), false);
    assert.equal(country.matchesRegion(value, 'unassigned'), true);
    assert.equal(country.matchesRegion(value, 'all'), true);
  }
  for (const value of [undefined, null]) {
    assert.equal(country.isCountryCode(value), false);
    for (const region of ['UG', 'KE', 'GB', 'all', 'unassigned']) assert.equal(country.matchesRegion(value, region), true);
  }
  for (const code of ['UG', 'KE', 'GB']) {
    assert.equal(country.isCountryCode(code), true);
    assert.equal(country.matchesRegion(code, code), true);
    assert.equal(country.matchesRegion(code, 'unassigned'), false);
    assert.equal(country.matchesRegion(code, 'UK'), false);
  }
  assert.equal(country.matchesRegion('KE', 'UG'), false);
});

test('London clock follows the March and October 2026 DST boundaries', () => {
  for (const [at, time, offset] of [
    ['2026-03-29T00:59:59Z', '00:59', 0],
    ['2026-03-29T01:00:00Z', '02:00', 60],
    ['2026-10-25T00:59:59Z', '01:59', 60],
    ['2026-10-25T01:00:00Z', '01:00', 0],
  ]) {
    const actual = country.countryClockParts('GB', new Date(at));
    assert.equal(actual.time, time);
    assert.equal(actual.offsetMinutes, offset);
    assert.equal(actual.date, at.slice(0, 10));
    assert.ok(actual.zone);
  }
  assert.equal(country.countryClockParts('GB', new Date('2026-07-01T23:30:00Z')).date, '2026-07-02');
});

test('East African clocks remain UTC+3 and local date does not follow the browser zone', () => {
  for (const code of ['UG', 'KE']) for (const at of ['2026-03-29T21:30:01.123Z', '2026-10-25T21:30:01.999Z']) {
    const actual = country.countryClockParts(code, new Date(at));
    assert.equal(actual.time, '00:30');
    assert.equal(actual.offsetMinutes, 180);
    assert.equal(actual.date, at.startsWith('2026-03') ? '2026-03-30' : '2026-10-26');
  }
  assert.throws(() => country.countryClockParts('UK', new Date()), RangeError);
  assert.throws(() => country.countryClockParts('UG', new Date('invalid')), RangeError);
});

test('draft keys separate profile, region and primitive without delimiter collisions', () => {
  const keys = new Set();
  for (const profile of ['profile:a', 'profile%3Aa', 'profile-b']) for (const region of ['UG', 'KE', 'GB']) for (const scope of ['registration', 'vat', 'holidays']) keys.add(country.countryDraftKey(profile, region, scope));
  assert.equal(keys.size, 27);
  assert.throws(() => country.countryDraftKey('', 'UG', 'vat'), RangeError);
  assert.throws(() => country.countryDraftKey('profile', 'UK', 'vat'), RangeError);
});

test('all ten primitive structures are explicit without assumed rates or acceptance', () => {
  assert.deepEqual(Object.keys(country.PRIMITIVE_META), ['vat', 'paye', 'social_security', 'withholding', 'holidays', 'bank_formats', 'mobile_money', 'currencies', 'einvoicing', 'data_protection']);
  assert.equal(Object.values(country.PRIMITIVE_META).filter(item => item.rates).length, 4);
  for (const item of Object.values(country.PRIMITIVE_META)) {
    assert.ok(item.name.length > 2);
    assert.ok(item.guidance.length > 60);
    assert.deepEqual(Object.keys(item), ['name', 'rates', 'guidance']);
  }
});

test('source evidence alone never grants verification or owner acceptance', () => {
  const evidence = { source_url: 'https://example.invalid/reference', source_date: '2026-12-01' };
  assert.equal(country.primitiveState(primitive()), 'empty');
  assert.equal(country.primitiveState(primitive({ ...evidence })), 'empty');
  assert.equal(country.primitiveState(primitive({ configuration: { rates: [], note: '   ', value: null } })), 'empty');
  assert.equal(country.primitiveState(primitive({ ...evidence, configuration: { rate: '0' } })), 'unverified');
  assert.equal(country.primitiveState(primitive({ ...evidence, configuration: { rate: 0 }, accepted_at: '2026-12-02T00:00:00Z' })), 'unverified');
  const verified = primitive({ ...evidence, configuration: { rate: '0' }, verified_at: '2026-12-02T00:00:00Z' });
  assert.equal(country.primitiveState(verified), 'verified');
  assert.equal(country.primitiveState({ ...verified, accepted_at: '2026-12-03T00:00:00Z' }), 'accepted');
  assert.equal(country.primitiveState({ ...verified, enabled: false, accepted_at: '2026-12-03T00:00:00Z' }), 'off');
  assert.equal(country.primitiveState(primitive({ verified_at: '2026-12-02T00:00:00Z', accepted_at: '2026-12-03T00:00:00Z' })), 'empty');
});

test('configuration parsing accepts an empty object and rejects malformed or oversized input', () => {
  assert.deepEqual(country.parsePrimitiveConfiguration('{}'), {});
  assert.deepEqual(country.parsePrimitiveConfiguration('{"bands":[],"effective_date":null}'), { bands: [], effective_date: null });
  for (const value of ['', '{', 'null', '[]', '1', '"value"', 'true']) assert.throws(() => country.parsePrimitiveConfiguration(value), /JSON object/);
  assert.throws(() => country.parsePrimitiveConfiguration(`{"note":"${'x'.repeat(16000)}"}`), /16,000/);
});
