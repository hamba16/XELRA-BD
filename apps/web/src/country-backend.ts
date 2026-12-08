import type { Backend } from './data';
import type { CountryCode } from './country';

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
    load: () => backend.load(country),
    signOut: () => backend.signOut(),
    rpc: (name, args) => regionalReads[name]
      ? backend.rpc(regionalReads[name], { ...args, p_country: country ?? null })
      : backend.rpc(name, args),
  };
}
