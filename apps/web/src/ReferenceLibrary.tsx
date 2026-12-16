import { useEffect, useId, useRef, useState } from 'react';
import { Chip, Collection, Detail, DIVISION_NAME, DIVISION_TONE } from './design/PageParts';
import { EmptyState } from './design/EmptyState';
import { REFERENCE_LIBRARY, REFERENCE_NOTICE, REFERENCE_VERSION, filterReferenceLibrary, referenceDraftKey, referenceOutline, type ReferenceEntry } from './reference/library';
import { DocumentPreview } from './DocumentPreview';
import { downloadDocx } from './document-docx';

const PAGE_SIZE = 10;
const KINDS = ['all', 'checklist', 'policy', 'catalogue', 'report'] as const;
interface Preferences { query: string; kind: string; division: string; selected: string; offset: number }
function restore(key: string): Preferences {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || '{}') as Partial<Preferences>;
    return { query: typeof value.query === 'string' ? value.query.slice(0, 200) : '', kind: KINDS.some(kind => kind === value.kind) ? value.kind! : 'all',
      division: ['all', 'ENG', 'AMG', 'COR'].includes(value.division || '') ? value.division! : 'all',
      selected: REFERENCE_LIBRARY.some(item => item.id === value.selected) ? value.selected! : '',
      offset: Number.isSafeInteger(value.offset) && Number(value.offset) >= 0 ? Math.min(Number(value.offset), REFERENCE_LIBRARY.length) : 0 };
  } catch { return { query: '', kind: 'all', division: 'all', selected: '', offset: 0 }; }
}
export default function ReferenceLibrary({ profileId, onDocumentTemplate }: { profileId: string; onDocumentTemplate: (id: string) => void }) {
  const key = `xelra-reference-library:${profileId}`;
  const [filters, setFilters] = useState(() => restore(key));
  const heading = useRef<HTMLHeadingElement>(null), returnTarget = useRef<HTMLButtonElement | null>(null), focusDetail = useRef(false);
  const search = useRef<HTMLInputElement>(null), id = useId();
  const entries = filterReferenceLibrary(filters.query, filters.kind, filters.division);
  const offset = Math.min(filters.offset, Math.max(0, Math.floor((entries.length - 1) / PAGE_SIZE) * PAGE_SIZE));
  const selected = REFERENCE_LIBRARY.find(item => item.id === filters.selected);
  useEffect(() => { try { sessionStorage.setItem(key, JSON.stringify(filters)); } catch { /* Working-copy save reports separately. */ } }, [key, filters]);
  useEffect(() => { if (focusDetail.current) { heading.current?.focus(); focusDetail.current = false; } }, [filters.selected]);
  const change = (value: Partial<Preferences>) => setFilters(current => ({ ...current, ...value, offset: 0, selected: '' }));
  return <section className="reference-library calm-page" aria-labelledby={`${id}-title`}>
    <header className="doc-toolbar">
      <p className="eyebrow">Dreniak working standards · reference edition {REFERENCE_VERSION}</p>
      <h2 id={`${id}-title`}>Operating reference library</h2>
      <p>From the first site observation to a reviewed decision. Start with a procedure, shape it to the work, and keep the evidence with the outcome.</p>
      <p className="muted">{REFERENCE_NOTICE}</p>
      <div className="doc-filters">
        <label className="doc-search">Search reference library<input ref={search} type="search" maxLength={200} value={filters.query} placeholder="Calibration, business case, leave…" onChange={event => change({ query: event.target.value })} /></label>
        <label>Resource type<select value={filters.kind} onChange={event => change({ kind: event.target.value })}>{KINDS.map(kind => <option key={kind} value={kind}>{kind === 'all' ? 'All resources' : kind === 'policy' ? 'Policy drafts' : kind === 'report' ? 'Report definitions' : kind === 'checklist' ? 'Checklists' : 'Catalogues'}</option>)}</select></label>
        <label>Reference division<select value={filters.division} onChange={event => change({ division: event.target.value })}><option value="all">All divisions</option><option value="ENG">Engineering</option><option value="AMG">Asset Management</option><option value="COR">Corporate</option></select></label>
      </div>
      <p className="muted" role="status">{entries.length} resources · {entries.length ? `${offset + 1}–${Math.min(offset + PAGE_SIZE, entries.length)}` : 'none'} in view. Division filters describe content; they do not change access.</p>
      {(filters.query || filters.kind !== 'all' || filters.division !== 'all') && <button type="button" onClick={() => { change({ query: '', kind: 'all', division: 'all' }); search.current?.focus(); }}>Clear reference filters</button>}
    </header>
    <div className={`reference-layout${selected ? ' has-detail' : ''}`}>
      <Collection aria-label="Reference resources">
        <ul className="reference-list">{entries.slice(offset, offset + PAGE_SIZE).map(entry => <li key={entry.id}>
          <button type="button" className="reference-choice" aria-pressed={selected?.id === entry.id} onClick={event => {
            returnTarget.current = event.currentTarget;
            if (selected?.id === entry.id) heading.current?.focus();
            else { focusDetail.current = true; setFilters(current => ({ ...current, selected: entry.id })); }
          }}>
            <span className="reference-choice-meta"><Chip tone={DIVISION_TONE[entry.division]}>{DIVISION_NAME[entry.division]}</Chip><span>{entry.kind === 'report' ? 'Report definition' : entry.kind === 'policy' ? 'Policy draft' : entry.kind}</span></span>
            <strong>{entry.title}</strong><span className="reference-summary">{entry.summary}</span>
          </button>
        </li>)}</ul>
        {!entries.length && <EmptyState title="No matching reference resources" body="Try a task, evidence type or service stage, or clear the filters to browse the full library." />}
        <div className="request-pagination"><button type="button" disabled={!offset} onClick={() => setFilters(current => ({ ...current, offset: offset - PAGE_SIZE }))}>Previous resources</button><button type="button" disabled={offset + PAGE_SIZE >= entries.length} onClick={() => setFilters(current => ({ ...current, offset: offset + PAGE_SIZE }))}>Next resources</button></div>
      </Collection>
      {selected && <Detail className="reference-detail" aria-labelledby={`${id}-detail`}>
        <div className="section-heading"><h3 id={`${id}-detail`} ref={heading} tabIndex={-1}>{selected.title}</h3><button type="button" onClick={() => { setFilters(current => ({ ...current, selected: '' })); (returnTarget.current?.isConnected ? returnTarget.current : search.current)?.focus(); }}>Close resource</button></div>
        <div className="actions"><Chip tone={DIVISION_TONE[selected.division]}>{DIVISION_NAME[selected.division]}</Chip><Chip>{selected.status}</Chip><span className="muted">Owner acceptance pending</span></div>
        <p>{selected.summary}</p><p className="muted">Suggested owner: {selected.owner}</p>
        <ol className="reference-lifecycle" aria-label="Reference lifecycle">{selected.lifecycle.map((stage, index) => <li key={stage}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{stage}</li>)}</ol>
        {selected.sections.map(section => <section key={section.heading} className="reference-section"><h4>{section.heading}</h4><ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul></section>)}
        {selected.kind === 'checklist' && <p className="notice">Use a reference starter in Work Orders, Maintenance or People → Records and checklists. An authorised manager reviews and saves the template before assigning a run. Due and evidence prompts are guidance; automatic enforcement is not added by this resource.</p>}
        {selected.documentTemplateId && <button type="button" onClick={() => onDocumentTemplate(selected.documentTemplateId!)}>Edit policy outline</button>}
        <WorkingCopy key={`${profileId}:${selected.id}`} entry={selected} profileId={profileId} />
        <p className="muted reference-source">Source: {selected.source}</p>
      </Detail>}
    </div>
  </section>;
}
function WorkingCopy({ entry, profileId }: { entry: ReferenceEntry; profileId: string }) {
  const key = referenceDraftKey(profileId, entry.id), [editing, setEditing] = useState(false);
  const [copy, setCopy] = useState(() => { try { return sessionStorage.getItem(key) ?? referenceOutline(entry); } catch { return referenceOutline(entry); } });
  const [notice, setNotice] = useState(''), [error, setError] = useState(''), [preview, setPreview] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { try { sessionStorage.setItem(key, copy); setNotice('Working copy saved in this tab for your profile.'); } catch { setNotice('Working copy could not be saved. Download it before leaving.'); } }, [key, copy]);
  return <section className="reference-section">
    <h4>Your working copy</h4><p className="muted">Adapt these defaults as a local working copy. Downloading does not adopt a policy, configure a rule or publish a record.</p>
    <div className="actions"><button type="button" aria-expanded={editing} onClick={() => setEditing(open => !open)}>{editing ? 'Close working copy' : 'Edit working copy'}</button>
      <button type="button" aria-expanded={preview} onClick={() => setPreview(value => !value)}>{preview ? 'Close preview' : 'Preview working copy'}</button>
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); setError(''); try { await downloadDocx(`${entry.id}-reference`, entry.title, copy); } catch (error) { setError((error as Error).message); } finally { setBusy(false); } }}>Download working copy</button></div>
    {editing && <label>Editable reference working copy<textarea rows={16} value={copy} onChange={event => setCopy(event.target.value)} /></label>}
    <p role="status" className="muted">{notice}</p>{error && <p role="alert" className="error">{error}</p>}
    {preview && <DocumentPreview title={entry.title} content={copy} />}
  </section>;
}
