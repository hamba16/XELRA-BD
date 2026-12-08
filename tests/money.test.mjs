import assert from 'node:assert/strict';
import test from 'node:test';
import { importTypeScript } from './helpers/typescript.mjs';
const m = await importTypeScript('apps/web/src/money.ts');
const minors = values => values.map(value => value.minor);
function random(seed) { let state = seed; return () => state = (Math.imul(state, 1664525) + 1013904223) >>> 0; }

test('currency precision and exact half-away rounding cover positive and negative money', () => {
  assert.deepEqual(m.CURRENCY_DECIMALS, { UGX: 0, GBP: 2, USD: 2, EUR: 2, KES: 2 });
  for (const [input, currency, expected] of [
    ['1.005', 'USD', 101], ['-1.005', 'USD', -101], ['1.004999999999999999', 'USD', 100],
    ['-1.004999999999999999', 'USD', -100], ['.005', 'USD', 1], ['-.005', 'USD', -1],
    ['-0.004', 'USD', 0], ['1.5', 'UGX', 2], ['-1.5', 'UGX', -2], ['  +12.30  ', 'GBP', 1230],
    ['12.', 'KES', 1200], ['90071992547409.91', 'USD', Number.MAX_SAFE_INTEGER],
  ]) assert.equal(m.parseMoney(input, currency).minor, expected);
});
test('whole-UGX history is unchanged across deterministic generated and boundary records', () => {
  const expected = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX', maximumFractionDigits: 0 });
  const next = random(0x58454c52);
  const values = [0, -0, 1, -1, 999, -999, 1000000, Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER];
  for (let i = 0; i < 2500; i++) values.push(next() * 1000 * (i % 2 ? -1 : 1));
  for (const amount of values) {
    assert.equal(m.formatLegacyUgx(amount), expected.format(amount));
    assert.equal(m.convertMoney(m.moneyFromMinor(amount, 'UGX'), 'UGX', '1').minor, amount === 0 ? 0 : amount);
  }
});
test('Intl formatting retains exact minor units even at safe-integer limits and in other locales', () => {
  assert.equal(m.formatMoney(m.moneyFromMinor(Number.MAX_SAFE_INTEGER, 'USD'), 'en-US'), '$90,071,992,547,409.91');
  assert.equal(m.formatMoney(m.moneyFromMinor(-Number.MAX_SAFE_INTEGER, 'USD'), 'en-US'), '-$90,071,992,547,409.91');
  for (const locale of ['en-US', 'en-GB', 'ar-EG']) {
    const expected = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
    for (const minor of [-125, -1, 0, 1, 125]) assert.equal(m.formatMoney(m.moneyFromMinor(minor, 'USD'), locale), expected.format(minor / 100));
  }
});
test('FX converts major-unit rates across currency precision without floating-point drift', () => {
  for (const [source, target, rate, expected] of [
    [m.parseMoney('1.23', 'USD'), 'UGX', '3675.5', 4521], [m.moneyFromMinor(1000, 'UGX'), 'USD', '0.00027', 27],
    [m.moneyFromMinor(1, 'UGX'), 'USD', '0.005', 1], [m.moneyFromMinor(-1, 'UGX'), 'USD', '0.005', -1],
    [m.moneyFromMinor(1, 'USD'), 'UGX', '50', 1], [m.moneyFromMinor(-1, 'USD'), 'UGX', '50', -1],
    [m.parseMoney('0.10', 'USD'), 'EUR', '0.1', 1], [m.parseMoney('123.45', 'KES'), 'GBP', '0.00624', 77],
  ]) assert.deepEqual(m.convertMoney(source, target, rate), { minor: expected, currency: target });
});
test('largest-remainder allocations conserve signed totals and remain within one minor unit of quota', () => {
  assert.deepEqual(minors(m.allocateMoney(m.moneyFromMinor(7, 'USD'), [5, 3, 2])), [4, 2, 1]);
  assert.deepEqual(minors(m.allocateMoney(m.moneyFromMinor(2, 'USD'), [1, 1, 1])), [1, 1, 0]);
  assert.deepEqual(minors(m.allocateMoney(m.moneyFromMinor(-2, 'USD'), [1, 1, 1])), [-1, -1, 0]);
  assert.deepEqual(minors(m.allocateMoney(m.moneyFromMinor(5, 'UGX'), [2, -1])), [10, -5]);
  const next = random(0x4d4f4e45), abs = v => v < 0n ? -v : v;
  for (let iteration = 0; iteration < 750; iteration++) {
    const total = (next() % 10001) - 5000, weights = Array.from({ length: (next() % 7) + 1 }, () => (next() % 11) - 4);
    if (weights.reduce((s, w) => s + w, 0) === 0) weights[0]++;
    const shares = m.allocateMoney(m.moneyFromMinor(total, 'USD'), weights), sum = weights.reduce((s, w) => s + BigInt(w), 0n);
    assert.equal(shares.reduce((s, share) => s + share.minor, 0), total);
    assert.deepEqual(m.allocateMoney(m.moneyFromMinor(total, 'USD'), weights), shares);
    assert.deepEqual(minors(m.allocateMoney(m.moneyFromMinor(-total, 'USD'), weights)), shares.map(s => s.minor === 0 ? 0 : -s.minor));
    shares.forEach((share, index) => {
      assert.ok(Number.isSafeInteger(share.minor));
      if (weights[index] === 0) assert.equal(share.minor, 0);
      assert.ok(abs(BigInt(share.minor) * sum - BigInt(total) * BigInt(weights[index])) < abs(sum));
    });
  }
});
test('malformed input, unknown currencies, invalid rates and overflows fail closed', () => {
  for (const currency of ['JPY', 'usd', '', 'toString', null]) { assert.equal(m.isCurrency(currency), false); assert.throws(() => m.parseMoney('1', currency)); }
  for (const input of ['', '.', '+', '--1', '1,000', '1e3', 'NaN', 'Infinity', '1/2', 1, '1'.repeat(257)]) assert.throws(() => m.parseMoney(input, 'USD'));
  for (const value of [0.1, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1, '1']) {
    assert.throws(() => m.moneyFromMinor(value, 'USD')); assert.throws(() => m.formatLegacyUgx(value));
    assert.throws(() => m.convertMoney({ minor: value, currency: 'USD' }, 'EUR', '1'));
  }
  for (const rate of ['0', '-0', '-1', '', 'NaN', 'Infinity', '1e3', '1/2', 1]) assert.throws(() => m.convertMoney(m.moneyFromMinor(100, 'USD'), 'EUR', rate));
  for (const weights of [[], [0], [1, -1], [0.5], [NaN], [Infinity], [, 1]]) assert.throws(() => m.allocateMoney(m.moneyFromMinor(100, 'USD'), weights));
  for (const amount of ['90071992547409.915', '-90071992547409.915']) assert.throws(() => m.parseMoney(amount, 'USD'), /safe integer/);
  assert.throws(() => m.convertMoney(m.moneyFromMinor(Number.MAX_SAFE_INTEGER, 'USD'), 'EUR', '2'), /safe integer/);
  assert.throws(() => m.allocateMoney(m.moneyFromMinor(Number.MAX_SAFE_INTEGER, 'USD'), [Number.MAX_SAFE_INTEGER, -(Number.MAX_SAFE_INTEGER - 1)]), /safe integer/);
});
