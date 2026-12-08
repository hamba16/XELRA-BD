export const CURRENCY_DECIMALS = Object.freeze({ UGX: 0, GBP: 2, USD: 2, EUR: 2, KES: 2 } as const);
export type Currency = keyof typeof CURRENCY_DECIMALS;
export type Money = Readonly<{ minor: number; currency: Currency }>;
type Ratio = Readonly<{ numerator: bigint; denominator: bigint }>;
const MAX_MINOR = BigInt(Number.MAX_SAFE_INTEGER);
const legacyUgxFormatter = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX', maximumFractionDigits: 0 });

export function isCurrency(value: unknown): value is Currency {
  return typeof value === 'string' && Object.hasOwn(CURRENCY_DECIMALS, value);
}
export function currencyDecimals(currency: Currency): number {
  if (!isCurrency(currency)) throw new RangeError('Currency must be one of UGX, GBP, USD, EUR, KES.');
  return CURRENCY_DECIMALS[currency];
}
function integer(value: number, label: string): bigint {
  if (!Number.isSafeInteger(value)) throw new RangeError(`${label} must be a safe integer.`);
  return BigInt(value);
}
function checkedMinor(value: bigint): number {
  if (value > MAX_MINOR || value < -MAX_MINOR) throw new RangeError('Amount exceeds the safe integer minor-unit range.');
  return Number(value);
}
const scale = (currency: Currency): bigint => 10n ** BigInt(currencyDecimals(currency));
function decimalRatio(input: string, label: string): Ratio {
  if (typeof input !== 'string') throw new TypeError(`${label} must be a decimal string.`);
  const value = input.trim();
  if (value.length > 256) throw new RangeError(`${label} exceeds the decimal input limit.`);
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) throw new TypeError(`${label} must contain a plain decimal number.`);
  const [whole, fraction = ''] = value.replace(/^[+-]/, '').split('.');
  const magnitude = BigInt(`${whole || '0'}${fraction}`);
  return { numerator: value.startsWith('-') ? -magnitude : magnitude, denominator: 10n ** BigInt(fraction.length) };
}
function roundRatio(numerator: bigint, denominator: bigint): bigint {
  const magnitude = numerator < 0n ? -numerator : numerator;
  const rounded = magnitude / denominator + (magnitude % denominator * 2n >= denominator ? 1n : 0n);
  return numerator < 0n ? -rounded : rounded;
}
function floorRatio(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator;
  return numerator < 0n && numerator % denominator !== 0n ? quotient - 1n : quotient;
}
export function moneyFromMinor(minor: number, currency: Currency): Money {
  currencyDecimals(currency);
  return Object.freeze({ minor: Number(integer(minor, 'Minor units')), currency });
}
function validateMoney(amount: Money): Money {
  if (amount === null || typeof amount !== 'object') throw new TypeError('Money must contain minor units and a currency.');
  return moneyFromMinor(amount.minor, amount.currency);
}
/** Parse major units exactly; halfway values round away from zero. */
export function parseMoney(amount: string, currency: Currency): Money {
  const factor = scale(currency), ratio = decimalRatio(amount, 'Amount');
  return moneyFromMinor(checkedMinor(roundRatio(ratio.numerator * factor, ratio.denominator)), currency);
}
/** Whole-UGX history keeps its current display, including negative zero. */
export function formatLegacyUgx(amount: number): string {
  integer(amount, 'Legacy UGX amount');
  return legacyUgxFormatter.format(amount);
}
/** Use Intl without losing cents to floating-point division at large values. */
export function formatMoney(amount: Money, locale = 'en-UG'): string {
  const value = validateMoney(amount), decimals = currencyDecimals(value.currency), factor = scale(value.currency);
  const minor = BigInt(value.minor), magnitude = minor < 0n ? -minor : minor, whole = magnitude / factor;
  const signedWhole: number | bigint = minor < 0n ? (whole === 0n ? -0 : -whole) : whole;
  const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency: value.currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  if (decimals === 0) return formatter.format(signedWhole);
  const fraction = new Intl.NumberFormat(locale, { useGrouping: false, minimumIntegerDigits: decimals, maximumFractionDigits: 0 }).format(magnitude % factor);
  return formatter.formatToParts(signedWhole).map(part => part.type === 'fraction' ? fraction : part.value).join('');
}
/** Rate is target major units per source major unit. No persisted amount is changed. */
export function convertMoney(amount: Money, target: Currency, rate: string): Money {
  const value = validateMoney(amount), targetScale = scale(target), sourceScale = scale(value.currency), exchange = decimalRatio(rate, 'Exchange rate');
  if (exchange.numerator <= 0n) throw new RangeError('Exchange rate must be greater than zero.');
  return moneyFromMinor(checkedMinor(roundRatio(BigInt(value.minor) * exchange.numerator * targetScale, exchange.denominator * sourceScale)), target);
}
/** Largest remainder; signed integer weights allowed, ties follow input order. */
export function allocateMoney(amount: Money, weights: readonly number[]): Money[] {
  const value = validateMoney(amount);
  if (!Array.isArray(weights) || weights.length === 0) throw new RangeError('Allocation requires at least one weight.');
  const exactWeights = Array.from(weights, weight => integer(weight, 'Allocation weight'));
  const weightTotal = exactWeights.reduce((sum, weight) => sum + weight, 0n);
  if (weightTotal === 0n) throw new RangeError('Allocation weights must sum to a nonzero value.');
  const sign = value.minor < 0 ? -1n : 1n, magnitude = BigInt(value.minor) * sign;
  const weightSign = weightTotal < 0n ? -1n : 1n, denominator = weightTotal * weightSign;
  const shares = exactWeights.map((weight, index) => {
    const numerator = magnitude * weight * weightSign, minor = floorRatio(numerator, denominator);
    return { index, minor, remainder: numerator - minor * denominator };
  });
  const remaining = magnitude - shares.reduce((sum, share) => sum + share.minor, 0n);
  const ranked = [...shares].sort((a, b) => a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1);
  for (const share of ranked.slice(0, Number(remaining))) share.minor += 1n;
  return shares.map(share => moneyFromMinor(checkedMinor(share.minor * sign), value.currency));
}
