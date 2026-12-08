import type { Currency } from './money';

export type CountryCode = 'UG' | 'KE' | 'GB';
export type RegionFilter = 'all' | CountryCode | 'unassigned';
export type PrimitiveCode = 'vat' | 'paye' | 'social_security' | 'withholding' | 'holidays' | 'bank_formats' | 'mobile_money' | 'currencies' | 'einvoicing' | 'data_protection';
export interface CountryPrimitive {
  code: PrimitiveCode;
  enabled: boolean;
  configuration: Record<string, unknown>;
  source_url: string | null;
  source_date: string | null;
  verified_at: string | null;
  accepted_at: string | null;
  version: number;
}
export interface Country {
  code: CountryCode;
  name: string;
  default_currency: Currency;
  time_zone: string;
  status: 'active';
  version: number;
  registrations: Record<string, string> | null;
  primitives: CountryPrimitive[];
}
export interface CountryWorkspace {
  viewer_time_zone: string;
  entity: { id: string; name: string };
  can_manage: boolean;
  can_accept: boolean;
  countries: Country[];
}

/** Geographic defaults only. Registration, statutory values and acceptance come from the server. */
export const COUNTRY_META: Record<CountryCode, { name: string; city: string; currency: Currency; timeZone: string }> = {
  UG: { name: 'Uganda', city: 'Kampala', currency: 'UGX', timeZone: 'Africa/Kampala' },
  KE: { name: 'Kenya', city: 'Nairobi', currency: 'KES', timeZone: 'Africa/Nairobi' },
  GB: { name: 'United Kingdom', city: 'London', currency: 'GBP', timeZone: 'Europe/London' },
};
export const PRIMITIVE_META: Record<PrimitiveCode, { name: string; rates: boolean; guidance: string }> = {
  vat: { name: 'VAT', rates: true, guidance: 'Add applicable rate bands, effective dates, exemptions and the scope they apply to. Use decimal strings for rates. Leave unknown values empty.' },
  paye: { name: 'Income tax / PAYE', rates: true, guidance: 'Add payroll bands, currency, assessment period, effective dates and relief rules from the responsible authority. Do not infer a tax rate.' },
  social_security: { name: 'Social security and pension', rates: true, guidance: 'Add employee and employer rules separately, with contribution bases, caps, currency and effective dates.' },
  withholding: { name: 'Withholding tax', rates: true, guidance: 'Describe payment categories, resident status, rates, exemptions and effective dates from an authoritative source.' },
  holidays: { name: 'Public holiday calendar', rates: false, guidance: 'Add confirmed dates in YYYY-MM-DD form, names, calendar year and observed-day rules. An empty calendar does not mean there are no holidays.' },
  bank_formats: { name: 'Bank formats', rates: false, guidance: 'Describe account fields, validation rules, supported payment references and statement formats. Configuration does not connect a bank or send payments.' },
  mobile_money: { name: 'Mobile money', rates: false, guidance: 'List applicable providers and statement formats. Keep provider credentials outside XELRA configuration. Adapter setup and provider acceptance are separate.' },
  currencies: { name: 'Currencies', rates: false, guidance: 'List applicable currency codes from UGX, GBP, USD, EUR and KES. This does not supply an exchange rate or alter stored transactions.' },
  einvoicing: { name: 'E-invoicing', rates: false, guidance: 'Describe the applicable scheme, document requirements and effective dates. A configured notice does not activate a submission connector.' },
  data_protection: { name: 'Data protection notices', rates: false, guidance: 'Identify applicable notice versions, purposes, retention review and effective dates. Do not put personal records, credentials or legal certification in this configuration.' },
};

export function isCountryCode(value: unknown): value is CountryCode {
  return value === 'UG' || value === 'KE' || value === 'GB';
}
/** Unassigned records remain visible in each region lens, without acquiring a country assignment. */
export function matchesRegion(country: unknown, region: RegionFilter): boolean {
  if (region === 'all') return true;
  if (region === 'unassigned') return !isCountryCode(country);
  return isCountryCode(region) && (country == null || country === region);
}
export function countryDraftKey(profileId: string, country: CountryCode, scope: PrimitiveCode | 'registration' | 'selection'): string {
  if (!profileId || !isCountryCode(country)) throw new RangeError('A profile and recognised country are required.');
  return `xelra-country:${encodeURIComponent(profileId)}:${country}:${scope}`;
}

/** Intl applies the country's IANA rules, including London's daylight-saving transitions. */
export function countryClockParts(country: CountryCode, at: Date, locale = 'en-GB'): { time: string; date: string; zone: string; offsetMinutes: number } {
  if (!isCountryCode(country) || !Number.isFinite(at.getTime())) throw new RangeError('A recognised country and valid time are required.');
  const timeZone = COUNTRY_META[country].timeZone;
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, calendar: 'gregory', numberingSystem: 'latn', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(at);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? '';
  const localAsUtc = Date.UTC(Number(value('year')), Number(value('month')) - 1, Number(value('day')), Number(value('hour')), Number(value('minute')), Number(value('second')));
  return {
    time: new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at),
    date: `${value('year')}-${value('month')}-${value('day')}`,
    zone: new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'short' }).formatToParts(at).find(part => part.type === 'timeZoneName')?.value ?? timeZone,
    offsetMinutes: (localAsUtc - Math.floor(at.getTime() / 1000) * 1000) / 60000,
  };
}

function hasValues(value: unknown): boolean {
  if (value == null || value === '') return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'object') return Object.values(value).some(hasValues);
  return true;
}
export type PrimitiveState = 'off' | 'empty' | 'unverified' | 'verified' | 'accepted';
export function primitiveState(primitive: CountryPrimitive): PrimitiveState {
  if (!primitive.enabled) return 'off';
  if (!hasValues(primitive.configuration)) return 'empty';
  if (!primitive.verified_at) return 'unverified';
  return primitive.accepted_at ? 'accepted' : 'verified';
}
export const PRIMITIVE_STATE_LABEL: Record<PrimitiveState, string> = {
  off: 'Off', empty: 'On · values not configured', unverified: 'On · values need verification', verified: 'On · verified', accepted: 'On · owner accepted',
};
export function parsePrimitiveConfiguration(input: string): Record<string, unknown> {
  if (input.length > 16000) throw new Error('Keep the configuration below 16,000 characters.');
  let value: unknown;
  try { value = JSON.parse(input); } catch { throw new Error('Enter a valid JSON object. Use {} to leave values empty.'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('The configuration must be a JSON object, such as {}.');
  return value as Record<string, unknown>;
}
