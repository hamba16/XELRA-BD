import { useId, useState } from 'react';
import type { Backend } from './data';
import { Chip, Collection, Workflow } from './design/PageParts';
import { LoadState, useRpc } from './workflow-ui';
import { countryDraftKey, isCountryCode, parsePrimitiveConfiguration, primitiveState, PRIMITIVE_META, PRIMITIVE_STATE_LABEL, type Country, type CountryCode, type CountryPrimitive, type CountryWorkspace, type PrimitiveCode } from './country';

type Draft = { version: number; values: Record<string, string> };
// The fallback retains drafts through navigation when this browser blocks session storage.
// Keys include the profile; nothing here is submitted without an explicit save.
const drafts = new Map<string, Draft | null>();
const selections = new Map<string, CountryCode>();
const registrationFields = [
  ['company', 'Company registration number'], ['tax', 'Tax registration number'],
  ['social_security', 'Social security registration number'], ['data_protection', 'Data protection registration number'],
  ['address', 'Registered address'],
] as const;
function message(error: unknown): string { return error instanceof Error ? error.message : 'The change could not be saved. Try again.'; }
function readDraft(key: string, initial: Draft): { draft: Draft; warning: string } {
  const retained = drafts.get(key);
  if (drafts.has(key)) return { draft: retained ?? initial, warning: '' };
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && 'version' in parsed && Number.isSafeInteger(parsed.version) && 'values' in parsed && parsed.values && typeof parsed.values === 'object' && !Array.isArray(parsed.values) && Object.values(parsed.values).every(value => typeof value === 'string')) {
        return { draft: { version: Number(parsed.version), values: { ...initial.values, ...parsed.values as Record<string, string> } }, warning: '' };
      }
    }
    return { draft: initial, warning: '' };
  } catch { return { draft: initial, warning: 'Browser storage is unavailable. Changes stay available during navigation, but download or copy them before closing this tab.' }; }
}
function useCountryDraft(key: string, initial: Draft) {
  const [loaded] = useState(() => readDraft(key, initial));
  const [draft, setDraft] = useState(loaded.draft), [notice, setNotice] = useState(loaded.warning);
  function change(name: string, value: string) {
    const next = { ...draft, values: { ...draft.values, [name]: value } };
    drafts.set(key, next); setDraft(next);
    try { sessionStorage.setItem(key, JSON.stringify(next)); setNotice('Draft saved in this tab.'); }
    catch { setNotice('Browser storage is unavailable. Your draft survives navigation, but copy it before closing this tab.'); }
  }
  function clear() {
    // A tombstone avoids restoring an old draft if storage removal fails.
    drafts.set(key, null);
    try { sessionStorage.removeItem(key); setNotice(''); }
    catch { setNotice('The saved browser draft could not be removed. It will be ignored during this session.'); }
  }
  function reset() { clear(); setDraft(initial); }
  return { draft, notice, change, clear, reset };
}
function DraftConflict({ draft, version, reset }: { draft: Draft; version: number; reset: () => void }) {
  if (draft.version === version) return null;
  return <div className="notice error" role="alert">
    <p>The saved record changed after this draft began. Your draft is preserved below. Copy any changes you want to keep, then load the latest saved values before editing again.</p>
    <button type="button" onClick={reset}>Discard draft and load saved values</button>
  </div>;
}

export default function CountrySettings(props: { backend: Backend; profileId: string }) {
  return <CountrySettingsForProfile key={props.profileId} {...props} />;
}
function CountrySettingsForProfile({ backend, profileId }: { backend: Backend; profileId: string }) {
  const state = useRpc<CountryWorkspace>(backend, 'country_workspace');
  const selectionKey = countryDraftKey(profileId, 'UG', 'selection');
  const [selected, setSelected] = useState<CountryCode>(() => {
    const retained = selections.get(selectionKey);
    if (retained) return retained;
    try { const value = sessionStorage.getItem(selectionKey); return isCountryCode(value) ? value : 'UG'; } catch { return 'UG'; }
  });
  const [editing, setEditing] = useState<PrimitiveCode | null>(null);
  const [busy, setBusy] = useState(''), [error, setError] = useState(''), [saved, setSaved] = useState('');
  const country = state.data?.countries.find(item => item.code === selected);
  async function toggle(primitive: CountryPrimitive) {
    if (!country || busy || !state.data?.can_manage) return;
    setBusy(primitive.code); setError(''); setSaved('');
    try {
      await backend.rpc('save_country_primitive', {
        p_country: country.code, p_code: primitive.code, p_version: primitive.version,
        p_enabled: !primitive.enabled, p_configuration: primitive.configuration,
        p_source_url: primitive.source_url, p_source_date: primitive.source_date,
      });
      setSaved(`${PRIMITIVE_META[primitive.code].name} ${primitive.enabled ? 'turned off' : 'turned on'}. Change recorded in the audit trail.`);
      state.reload();
    } catch (failure) { setError(message(failure)); } finally { setBusy(''); }
  }
  return <section id="settings-countries" className="settings-card">
    <div className="settings-section-copy">
      <p className="eyebrow">Operating regions</p><h2>Countries and Primitives</h2>
      <p>One legal entity, Dreniak Limited. Uganda, Kenya and the United Kingdom operate as active regions.</p>
    </div>
    <div className="settings-controls">
      <LoadState {...state} />
      {error && <div className="notice error"><p role="alert">{error}</p><button type="button" onClick={() => { setError(''); state.reload(); }}>Refresh saved settings</button></div>}
      {saved && <p role="status">{saved}</p>}
      {state.data && <>
        <label><span>Country</span><select aria-label="Country" value={selected} onChange={event => {
          const value = event.target.value;
          if (!isCountryCode(value)) return;
          setSelected(value); setEditing(null); setError(''); setSaved(''); selections.set(selectionKey, value);
          try { sessionStorage.setItem(selectionKey, value); } catch { /* The profile-scoped memory fallback remains available. */ }
        }}>{state.data.countries.map(item => <option value={item.code} key={item.code}>{item.name}</option>)}</select></label>
        {country ? <>
          <p><strong>{state.data.entity.name}</strong> · {country.name} <Chip>Active region</Chip> · {country.default_currency} · {country.time_zone}</p>
          <Collection aria-label={`${country.name} setup completeness`} heading={<h3>Country setup completeness</h3>}>
            <p>Configuration, verification and owner acceptance are separate steps. Optional registration details start empty. No country is pre-certified.</p>
            <p className="muted">{country.primitives.filter(item => primitiveState(item) === 'accepted').length} of {country.primitives.length} primitives owner accepted. Turning a primitive off keeps its saved values and history.</p>
            <ul className="calm-list">{country.primitives.map(primitive => {
              const meta = PRIMITIVE_META[primitive.code], status = primitiveState(primitive);
              return <li key={primitive.code}>
                <div><strong>{meta.name}</strong> <Chip tone={status === 'accepted' ? 'ok' : status === 'unverified' ? 'warn' : 'neutral'}>{PRIMITIVE_STATE_LABEL[status]}</Chip></div>
                <div className="actions">
                  <button type="button" role="switch" aria-checked={primitive.enabled} aria-label={`${meta.name} enabled for ${country.name}`} disabled={!state.data?.can_manage || !!busy} onClick={() => void toggle(primitive)}>{busy === primitive.code ? 'Saving…' : primitive.enabled ? 'Turn off' : 'Turn on'}</button>
                  <button type="button" aria-expanded={editing === primitive.code} onClick={() => setEditing(editing === primitive.code ? null : primitive.code)}>{editing === primitive.code ? 'Close' : status === 'empty' && state.data?.can_manage ? meta.rates ? 'Add rates' : 'Add configuration' : 'View configuration'}<span className="sr-only"> for {meta.name}</span></button>
                </div>
                {editing === primitive.code && <PrimitiveEditor key={`${country.code}:${primitive.code}:${primitive.version}`} backend={backend} profileId={profileId} country={country.code} primitive={primitive} canManage={state.data?.can_manage ?? false} canAccept={state.data?.can_accept ?? false} onSaved={() => { setSaved(`${meta.name} settings saved. Review the updated status before use.`); state.reload(); }} onRefresh={state.reload} />}
              </li>;
            })}</ul>
          </Collection>
          <RegistrationEditor key={`${country.code}:${country.version}`} backend={backend} profileId={profileId} country={country} canManage={state.data.can_manage} onSaved={() => { setSaved('Registration details saved.'); state.reload(); }} onRefresh={state.reload} />
        </> : <p role="status">This country is unavailable. Refresh the saved settings to try again.</p>}
      </>}
    </div>
  </section>;
}

function RegistrationEditor({ backend, profileId, country, canManage, onSaved, onRefresh }: { backend: Backend; profileId: string; country: Country; canManage: boolean; onSaved: () => void; onRefresh: () => void }) {
  const id = useId();
  const form = useCountryDraft(countryDraftKey(profileId, country.code, 'registration'), { version: country.version, values: Object.fromEntries(registrationFields.map(([key]) => [key, country.registrations?.[key] ?? ''])) });
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (!canManage) return <p className="muted">Registration details can be viewed and maintained by Directors and Admin.</p>;
  return <form className="form-panel" aria-labelledby={`${id}-title`} aria-busy={busy} onSubmit={async event => {
    event.preventDefault(); if (busy || form.draft.version !== country.version) return;
    setBusy(true); setError('');
    try {
      await backend.rpc('save_country_registration', { p_country: country.code, p_version: form.draft.version, p_details: Object.fromEntries(registrationFields.map(([key]) => [key, form.draft.values[key].trim()])) });
      form.clear(); onSaved();
    } catch (failure) { setError(message(failure)); } finally { setBusy(false); }
  }}>
    <h3 id={`${id}-title`}>Registration details</h3><p>All fields are optional. Enter the registrations and address that apply to this operating region.</p>
    <DraftConflict draft={form.draft} version={country.version} reset={form.reset} />
    <div className="form-grid">{registrationFields.map(([key, label]) => <label key={key}><span>{label}</span>{key === 'address' ? <textarea aria-label={label} rows={3} maxLength={1000} disabled={busy} value={form.draft.values[key]} onChange={event => form.change(key, event.target.value)} /> : <input maxLength={200} disabled={busy} value={form.draft.values[key]} onChange={event => form.change(key, event.target.value)} />}</label>)}</div>
    {error && <div className="notice error"><p role="alert">{error}</p><button type="button" onClick={onRefresh}>Refresh saved values; keep my draft</button></div>}
    <div className="actions"><button className="primary" disabled={busy || form.draft.version !== country.version}>{busy ? 'Saving…' : 'Save registration details'}</button><small role="status">{form.notice}</small></div>
  </form>;
}

function PrimitiveEditor({ backend, profileId, country, primitive, canManage, canAccept, onSaved, onRefresh }: { backend: Backend; profileId: string; country: CountryCode; primitive: CountryPrimitive; canManage: boolean; canAccept: boolean; onSaved: () => void; onRefresh: () => void }) {
  const id = useId(), meta = PRIMITIVE_META[primitive.code];
  const form = useCountryDraft(countryDraftKey(profileId, country, primitive.code), { version: primitive.version, values: { configuration: JSON.stringify(primitive.configuration, null, 2), source_url: primitive.source_url ?? '', source_date: primitive.source_date ?? '' } });
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [reviewed, setReviewed] = useState(false);
  const stale = form.draft.version !== primitive.version, status = primitiveState(primitive);
  const dirty = form.draft.values.configuration !== JSON.stringify(primitive.configuration, null, 2) || form.draft.values.source_url !== (primitive.source_url ?? '') || form.draft.values.source_date !== (primitive.source_date ?? '');
  async function review(action: 'verify' | 'accept') {
    if (busy || stale || dirty || !reviewed || !canManage) return;
    setBusy(true); setError('');
    try { await backend.rpc('review_country_primitive', { p_country: country, p_code: primitive.code, p_version: primitive.version, p_action: action }); onSaved(); }
    catch (failure) { setError(message(failure)); } finally { setBusy(false); }
  }
  return <Workflow aria-label={`${meta.name} configuration`} heading={<h4>{meta.name} configuration</h4>}>
    <form className="form-panel" aria-labelledby={`${id}-title`} aria-busy={busy} onSubmit={async event => {
      event.preventDefault(); if (busy || stale || !canManage) return;
      setBusy(true); setError('');
      try {
        const configuration = parsePrimitiveConfiguration(form.draft.values.configuration);
        await backend.rpc('save_country_primitive', { p_country: country, p_code: primitive.code, p_version: form.draft.version, p_enabled: primitive.enabled, p_configuration: configuration, p_source_url: form.draft.values.source_url.trim() || null, p_source_date: form.draft.values.source_date || null });
        form.clear(); onSaved();
      } catch (failure) { setError(message(failure)); } finally { setBusy(false); }
    }}>
      <h5 id={`${id}-title`}>{meta.rates ? 'Rates and evidence' : 'Values and evidence'}</h5>
      <p id={`${id}-guidance`}>{meta.guidance}</p><p>Use a JSON object with descriptive keys. Start with <code>{'{}'}</code> when values are unknown. A source URL alone does not verify a configuration; saving changes requires a fresh review.</p>
      <DraftConflict draft={form.draft} version={primitive.version} reset={form.reset} />
      <div className="form-grid">
        <label><span>Configuration (JSON)</span><textarea aria-label="Configuration (JSON)" rows={8} maxLength={16000} spellCheck={false} aria-describedby={`${id}-guidance`} readOnly={!canManage} disabled={busy} value={form.draft.values.configuration} onChange={event => form.change('configuration', event.target.value)} /></label>
        <label><span>Authoritative source URL</span><input type="url" maxLength={2000} placeholder="https://" readOnly={!canManage} disabled={busy} value={form.draft.values.source_url} onChange={event => form.change('source_url', event.target.value)} /></label>
        <label><span>Source publication / effective date</span><input type="date" readOnly={!canManage} disabled={busy} value={form.draft.values.source_date} onChange={event => form.change('source_date', event.target.value)} /></label>
      </div>
      {canManage && <div className="actions"><button className="primary" disabled={busy || stale}>{busy ? 'Saving…' : 'Save unverified configuration'}</button><small role="status">{form.notice}</small></div>}
    </form>
    <p className="muted">Source verified: {primitive.verified_at ? new Date(primitive.verified_at).toLocaleDateString('en-GB') : 'Not verified'} · Owner accepted: {primitive.accepted_at ? new Date(primitive.accepted_at).toLocaleDateString('en-GB') : 'Not accepted'}</p>
    {canManage && primitive.enabled && status !== 'empty' && <>
      <label><input type="checkbox" checked={reviewed} disabled={busy || dirty || stale} onChange={event => setReviewed(event.target.checked)} /> I checked the saved configuration against the published source, its date and applicability to this country.</label>
      {dirty && <p className="muted">Save your draft before reviewing the saved configuration.</p>}
      <div className="actions"><button type="button" disabled={busy || stale || dirty || !reviewed || !primitive.source_url || !primitive.source_date || !!primitive.verified_at} onClick={() => void review('verify')}>Record source verification</button>{canAccept && <button type="button" disabled={busy || stale || dirty || !reviewed || !primitive.verified_at || !!primitive.accepted_at} onClick={() => void review('accept')}>Accept for Dreniak</button>}</div>
    </>}
    {error && <div className="notice error"><p role="alert">{error}</p><button type="button" onClick={onRefresh}>Refresh saved values; keep my draft</button></div>}
  </Workflow>;
}
