import type { Backend, Snapshot } from './data';
import type { CountryCode, CountryWorkspace } from './country';

type SnapshotRows = Pick<Snapshot, 'projects' | 'documents' | 'people' | 'records'>;
type ReadResult<T> = { data: T | null; error: { code?: string; message: string } | null };

/** Allow frontend rollout before the additive country migrations, without masking access failures. */
export async function loadCountrySnapshot(
  readRegional: () => PromiseLike<ReadResult<SnapshotRows>>,
  readCountry: () => PromiseLike<ReadResult<CountryWorkspace>>,
  readLegacy: () => Promise<SnapshotRows>,
  region?: CountryCode,
): Promise<SnapshotRows & { country?: CountryWorkspace; region?: CountryCode }> {
  const [snapshot, countries] = await Promise.all([readRegional(), readCountry()]);
  let unavailable = false;
  for (const [result, name] of [[snapshot, 'regional_snapshot'], [countries, 'country_workspace']] as const) {
    if (!result.error) continue;
    if (result.error.code === 'PGRST202' && result.error.message.includes(name)) unavailable = true;
    else throw Error(result.error.message);
  }
  if (unavailable) {
    if (region) throw Error('Regional filtering is unavailable until the country database update is applied. Select All regions.');
    return readLegacy();
  }
  if (!snapshot.data || !countries.data) throw Error('The country workspace could not be loaded. Refresh to try again.');
  return { ...snapshot.data, country: countries.data, region };
}

// Only these reads have server-side country predicates. Writes retain their
// explicit arguments; choosing a Region can never retag an existing draft.
const regionalReads: Readonly<Record<string, string>> = {
  register_page: 'regional_register_page',
  financial_page: 'regional_financial_page',
  dashboard: 'regional_dashboard',
  document_library: 'regional_document_library',
  document_facets: 'regional_document_facets',
};
export function regionBackend(backend: Backend, country?: CountryCode): Backend {
  return {
    localFiles: backend.localFiles,
    load: () => backend.load(country),
    signOut: () => backend.signOut(),
    rpc: (name, args) => regionalReads[name]
      ? backend.rpc(regionalReads[name], { ...args, p_country: country ?? null })
      : backend.rpc(name, args),
  };
}
