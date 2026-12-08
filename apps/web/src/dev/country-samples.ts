// In-memory development simulation. Never imported by the production application.
import type { Profile, Snapshot } from '../data';
import { COUNTRY_META, PRIMITIVE_META, isCountryCode, type CountryCode, type CountryWorkspace, type PrimitiveCode } from '../country';
import sampleProfiles from './sample-profiles.json';

type Row = Record<string, unknown>;
type Audit = (action: string, entity: string, detail: Row) => void;
const operations = new Set(['country_workspace', 'save_country_registration', 'save_country_primitive', 'review_country_primitive', 'viewer_time_zone', 'save_viewer_time_zone']);
const isObject = (value: unknown): value is Row => !!value && typeof value === 'object' && !Array.isArray(value);
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;
const normalized = (value: unknown): unknown => Array.isArray(value) ? value.map(normalized)
  : isObject(value) ? Object.fromEntries(Object.keys(value).sort().map(key => [key, normalized(value[key])])) : value;
const same = (left: unknown, right: unknown) => JSON.stringify(normalized(left)) === JSON.stringify(normalized(right));

export function sampleCountryCapabilities(profile: Profile): { manage: boolean; accept: boolean } {
  const configured = sampleProfiles.find(item => item.id === profile.id);
  const roles = configured?.roleCodes ??
    (['dev-director', 'test-showcase'].includes(profile.id) && profile.principal === 'staff' ? ['central_director']
      : profile.id === 'test-it' && profile.principal === 'it_admin' ? ['it_admin'] : []);
  const accept = roles.some(role => role === 'central_director' || role === 'director_eng');
  return { manage: accept || roles.includes('it_admin'), accept };
}
export function sampleRegion(value: unknown): CountryCode | undefined {
  if (value == null) return undefined;
  if (!isCountryCode(value)) throw Error('Unknown operating country.');
  return value;
}
export function sampleCountry(row: object): CountryCode | null {
  const value: unknown = Reflect.get(row, 'country_code');
  return isCountryCode(value) ? value : null;
}
export function sampleMatchesRegion(row: object, country?: CountryCode): boolean {
  return !country || sampleCountry(row) === null || sampleCountry(row) === country;
}

export function createCountrySamples(profile: Profile, snapshot: Snapshot, audit: Audit) {
  const capabilities = sampleCountryCapabilities(profile);
  let timeZone = 'Africa/Kampala';
  const state: CountryWorkspace = {
    entity: { id: 'dreniak-limited', name: 'Dreniak Limited' },
    viewer_time_zone: timeZone,
    can_manage: capabilities.manage,
    can_accept: capabilities.accept,
    countries: (['UG', 'KE', 'GB'] as const).map(code => ({
      code, name: COUNTRY_META[code].name, default_currency: COUNTRY_META[code].currency,
      time_zone: COUNTRY_META[code].timeZone, status: 'active', version: 1, registrations: {},
      primitives: (Object.keys(PRIMITIVE_META) as PrimitiveCode[]).sort().map(code => ({
        code, enabled: true, configuration: {}, source_url: null, source_date: null,
        verified_at: null, accepted_at: null, version: 1,
      })),
    })),
  };
  const requireActive = () => {
    if (snapshot.people.find(person => person.id === profile.id)?.status !== 'active') throw Error('An active profile is required.');
  };
  const requireWrite = (accept = false, own = false) => {
    if (profile.impersonation?.active) throw Error('Read-only while viewing as another user.');
    requireActive();
    if (!own && !(accept ? capabilities.accept : capabilities.manage)) throw Error('Only a current Director or Admin can manage country settings; acceptance needs a Director.');
  };
  const workspace = () => {
    requireActive();
    const result = structuredClone(state);
    result.can_manage = capabilities.manage && !profile.impersonation?.active;
    result.can_accept = capabilities.accept && !profile.impersonation?.active;
    if (!capabilities.manage) for (const country of result.countries) country.registrations = null;
    return { ...result, viewer_time_zone: timeZone };
  };
  const hash = async (value: unknown) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(normalized(value)))))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('');
  return {
    has: (name: string) => operations.has(name),
    workspace,
    async rpc(name: string, args: Row): Promise<unknown> {
      if (name === 'country_workspace') return workspace();
      if (name === 'viewer_time_zone') { requireActive(); return timeZone; }
      if (name === 'save_viewer_time_zone') {
        requireWrite(false, true);
        const selected = typeof args.p_time_zone === 'string' ? args.p_time_zone.trim() : '';
        if (!selected || selected.length > 100) throw Error('Choose a valid time zone.');
        try { new Intl.DateTimeFormat('en-GB', { timeZone: selected }).format(); }
        catch { throw Error('Choose a valid time zone.'); }
        if (selected !== timeZone) audit('person.time_zone_saved', profile.id, { before: timeZone, after: selected });
        timeZone = selected;
        return timeZone;
      }
      requireWrite(name === 'review_country_primitive' && args.p_action === 'accept');
      const country = state.countries.find(item => item.code === args.p_country);
      if (!country) throw Error('Unknown operating country.');
      if (name === 'save_country_registration') {
        if (args.p_version !== country.version) throw Error('This country changed. Refresh before saving.');
        const details = args.p_details;
        if (!isObject(details) || bytes(details) > 8192) throw Error('Provide bounded registration details.');
        if (Object.entries(details).some(([key, value]) => !['company', 'tax', 'social_security', 'data_protection', 'address'].includes(key)
          || typeof value !== 'string' || value.length > 1000)) throw Error('Use only the five registration fields, each at most 1000 characters.');
        const next = Object.fromEntries(Object.entries(details).map(([key, value]) => [key, String(value).trim()]).filter(([, value]) => value));
        const before = country.registrations ?? {};
        if (!same(next, before)) {
          const changed = [...new Set([...Object.keys(before), ...Object.keys(next)])].filter(key => before[key] !== next[key]).sort();
          country.registrations = next;
          country.version++;
          audit('country.registration_saved', country.code, { changed_fields: changed, version: country.version, before_sha256: await hash(before), after_sha256: await hash(next) });
        }
        return workspace();
      }
      const primitive = country.primitives.find(item => item.code === args.p_code);
      if (!primitive) throw Error('Unknown country primitive.');
      if (primitive.version !== args.p_version) throw Error('This primitive changed. Refresh before saving.');
      const before = structuredClone(primitive);
      if (name === 'save_country_primitive') {
        const configuration = args.p_configuration;
        if (typeof args.p_enabled !== 'boolean' || !isObject(configuration) || bytes(configuration) > 16384) throw Error('Provide an enabled state and bounded configuration object.');
        const source = typeof args.p_source_url === 'string' ? args.p_source_url.trim() || null : null;
        const date = typeof args.p_source_date === 'string' ? args.p_source_date : null;
        if ((source === null) !== (date === null) || (source !== null && (source.length > 2048
          || !/^https:\/\/[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?([/:?#][^\s@]*)?$/.test(source)))
          || (date !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))
            || new Date(date).toISOString().slice(0, 10) !== date || date > new Date().toISOString().slice(0, 10)))) {
          throw Error('Use an HTTPS source and a source date no later than today, or leave both empty.');
        }
        const material = !same(primitive.configuration, configuration) || primitive.source_url !== source || primitive.source_date !== date;
        if (!material && primitive.enabled === args.p_enabled) return workspace();
        Object.assign(primitive, { enabled: args.p_enabled, configuration: structuredClone(configuration), source_url: source, source_date: date, version: primitive.version + 1 });
        if (material) { primitive.verified_at = null; primitive.accepted_at = null; }
        audit(material ? 'country.primitive_saved' : 'country.primitive_toggled', `${country.code}:${primitive.code}`, { before, after: structuredClone(primitive) });
      } else if (name === 'review_country_primitive') {
        if (args.p_action !== 'verify' && args.p_action !== 'accept') throw Error('Choose verify or accept.');
        if (!primitive.enabled || !Object.keys(primitive.configuration).length || !primitive.source_url || !primitive.source_date) throw Error('Enable and configure this primitive with dated source evidence before reviewing.');
        if (args.p_action === 'accept' && !primitive.verified_at) throw Error('Record manual source verification before owner acceptance.');
        if (args.p_action === 'verify' ? primitive.verified_at : primitive.accepted_at) return workspace();
        if (args.p_action === 'verify') primitive.verified_at = new Date().toISOString();
        else primitive.accepted_at = new Date().toISOString();
        primitive.version++;
        audit(`country.primitive_${args.p_action === 'verify' ? 'verified' : 'accepted'}`, `${country.code}:${primitive.code}`, { before, after: structuredClone(primitive), review: 'manual source review' });
      } else throw Error('This country action is not available in the development simulation.');
      return workspace();
    },
  };
}
