import { useEffect, useId, useState } from 'react';
import type { Backend } from './data';
import { Chip } from './design/PageParts';
import { COUNTRY_META, countryClockParts, isCountryCode, type CountryCode, type RegionFilter } from './country';

export function CountryClockStrip() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, 60000 - Date.now() % 60000);
    };
    tick();
    const refresh = () => { clearTimeout(timer); tick(); };
    document.addEventListener('visibilitychange', refresh);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  return <div className="country-clock-strip" role="group" aria-label="Operating region clocks">
    {(Object.keys(COUNTRY_META) as CountryCode[]).map(code => {
      const clock = countryClockParts(code, now);
      return <span key={code}><span>{COUNTRY_META[code].city}</span> <time dateTime={now.toISOString()} title={`${clock.date} · ${clock.zone}`}>{clock.time}</time> <small>{clock.zone}</small></span>;
    })}
  </div>;
}

export function RegionControl({ value, onChange }: { value: Exclude<RegionFilter, 'unassigned'>; onChange: (value: Exclude<RegionFilter, 'unassigned'>) => void }) {
  const id = useId();
  return <label className="country-region-control"><span>Region</span><select aria-label="Region" value={value} aria-describedby={`${id}-hint`} title="Unassigned records remain visible in every region." onChange={event => {
    const next = event.target.value;
    if (next === 'all' || isCountryCode(next)) onChange(next);
  }}><option value="all">All regions</option>{(Object.keys(COUNTRY_META) as CountryCode[]).map(code => <option value={code} key={code}>{COUNTRY_META[code].name}</option>)}</select><small className="sr-only" id={`${id}-hint`}>Unassigned records remain visible in every region. The filter does not assign a country to a record.</small></label>;
}

export function CountryChip({ country }: { country: unknown }) {
  return <Chip>{isCountryCode(country) ? COUNTRY_META[country].name : country == null || country === '' ? 'Unassigned region' : 'Unknown region'}</Chip>;
}

type AssignmentKind = 'project' | 'record' | 'financial' | 'person';
type AssignmentProps = {
  backend: Backend;
  profileId: string;
  kind: AssignmentKind;
  id: string;
  country: CountryCode | null;
  version: number;
  canManage: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onChanged: () => void;
};
type AssignmentDraft = { country: CountryCode | null; version: number };
const assignmentDrafts = new Map<string, AssignmentDraft | null>();

export function CountryAssignment(props: AssignmentProps) {
  if (!props.canManage || props.disabled) return <div className="country-assignment"><CountryChip country={props.country} />{props.disabledReason && <small>{props.disabledReason}</small>}</div>;
  return <AssignmentForm key={`${props.profileId}:${props.kind}:${props.id}:${props.version}`} {...props} />;
}

function AssignmentForm({ backend, profileId, kind, id, country, version, onChanged }: AssignmentProps) {
  const key = `xelra-country-assignment:${encodeURIComponent(profileId)}:${kind}:${encodeURIComponent(id)}`;
  const initial = { country, version };
  const [loaded] = useState(() => {
    if (assignmentDrafts.has(key)) return { draft: assignmentDrafts.get(key) ?? initial, warning: '' };
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const saved: unknown = JSON.parse(raw);
        if (saved && typeof saved === 'object' && 'country' in saved && (saved.country === null || isCountryCode(saved.country)) && 'version' in saved && Number.isSafeInteger(saved.version)) return { draft: { country: saved.country, version: Number(saved.version) }, warning: '' };
      }
      return { draft: initial, warning: '' };
    } catch { return { draft: initial, warning: 'Browser storage is unavailable. Your selection survives navigation in this session.' }; }
  });
  const [draft, setDraft] = useState(loaded.draft), [notice, setNotice] = useState(loaded.warning);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const stale = draft.version !== version;
  function clear() {
    assignmentDrafts.set(key, null);
    try { sessionStorage.removeItem(key); } catch { /* The tombstone prevents this session restoring the obsolete value. */ }
  }
  return <form className="country-assignment" aria-label="Assign operating region" aria-busy={busy} onSubmit={async event => {
    event.preventDefault(); if (busy || stale || draft.country === country) return;
    setBusy(true); setError('');
    try {
      await backend.rpc('assign_country', { p_kind: kind, p_id: id, p_country: draft.country, p_version: draft.version });
      clear(); setNotice('Country assignment saved.'); onChanged();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'The country assignment could not be saved.'); }
    finally { setBusy(false); }
  }}>
    <label><span>Operating region</span><select aria-label="Operating region" value={draft.country ?? ''} disabled={busy} onChange={event => {
      const value = event.target.value;
      if (value !== '' && !isCountryCode(value)) return;
      const next = { ...draft, country: value || null } as AssignmentDraft;
      setDraft(next); assignmentDrafts.set(key, next); setError('');
      try { sessionStorage.setItem(key, JSON.stringify(next)); setNotice('Draft saved in this tab.'); }
      catch { setNotice('Browser storage is unavailable. Your selection survives navigation in this session.'); }
    }}><option value="">Unassigned</option>{(Object.keys(COUNTRY_META) as CountryCode[]).map(code => <option value={code} key={code}>{COUNTRY_META[code].name}</option>)}</select></label>
    <button type="submit" disabled={busy || stale || draft.country === country}>{busy ? 'Saving…' : 'Save region'}</button>
    {stale && <div className="notice error" role="alert"><p>This record changed after your selection. The selected region is preserved. Load the saved record and review before changing it.</p><button type="button" onClick={() => { clear(); setDraft(initial); setNotice('Latest saved region loaded.'); }}>Discard selection and load saved region</button></div>}
    {error && <div className="notice error"><p role="alert">{error}</p><button type="button" onClick={onChanged}>Refresh record; keep my selection</button></div>}
    {notice && <small role="status">{notice}</small>}
  </form>;
}
