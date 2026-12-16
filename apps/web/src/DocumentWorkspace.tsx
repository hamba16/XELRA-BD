import { useEffect, useRef, useState, type ReactNode } from 'react';
import { downloadFile, type Backend, type Division, type DocumentRow, type Profile } from './data';
import { Action, DivisionField, LoadState, RpcForm, options, useRpc } from './workflow-ui';
import DocumentHistory from './DocumentHistory';
import DocumentReader from './DocumentReader';
import LocalDocumentFile from './LocalDocumentFile';
import DocumentTemplates from './DocumentTemplates';
import { DOCUMENT_TEMPLATES, templateDraft, validateDocumentExcerpt } from './document-templates';
import { validateDocumentContent } from './document-content';
import { downloadDocx } from './document-docx';
import { PageHero, type HeroTone } from './design/PageHero';
import { FigureRow } from './design/PageParts';
import { formatViewerDate, useCountryContext } from './CountryContext';
import { CountryChip } from './CountryControls';

interface Page { items: DocumentRow[]; has_more: boolean }
interface Facets { total: number; divisions: Record<string, number>; types: Record<string, number>; projects: { code: string; division: Division; count: number }[]; awaiting_review: number }
interface Library { id: string; label: string; hint: string; division: Division | null; type: string | null; project: string | null }

export const DOC_TYPES: Record<string, string> = {
  RPT: 'Report', DWG: 'Drawing', LTR: 'Letter', CTR: 'Contract', VAR: 'Variation', QTN: 'Quotation', PO: 'Purchase order',
  INV: 'Invoice', MIN: 'Minutes', POL: 'Policy', FRM: 'Form', CRT: 'Certificate', PHO: 'Photo set', OTH: 'Other',
};
const DIVISION_NAMES: Record<string, string> = { ENG: 'Engineering', AMG: 'Asset Management', COR: 'Company' };
const STATUSES = ['all', 'draft', 'in_review', 'released', 'superseded', 'withdrawn'];
const statusLabel = (status: string) => status.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase());
const typeOf = (d: DocumentRow) => d.doc_type || d.doc_no.split('-')[3] || 'OTH';
const store = {
  get(key: string) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } },
};

function libraries(profile: Profile, facets: Facets | null): { main: Library[]; projects: Library[] } {
  const external = profile.principal !== 'staff' && profile.principal !== 'it_admin';
  const seen = profile.permissions.includes('view.combined') ? ['COR', 'ENG', 'AMG'] : profile.divisions;
  const main: Library[] = [{ id: 'all', label: external ? 'All shared files' : 'All documents', hint: 'Everything you can open', division: null, type: null, project: null }];
  if (!external) main.push({ id: 'policies', label: 'Policy library', hint: 'Released company policies', division: null, type: 'POL', project: null });
  if (!external && profile.permissions.includes('documents.read')) for (const division of ['COR', 'ENG', 'AMG'] as Division[]) {
    if (seen.includes(division))
      main.push({ id: `div-${division}`, label: DIVISION_NAMES[division], hint: division === 'COR' ? 'Forms, minutes, policies' : `${DIVISION_NAMES[division]} records`, division, type: null, project: null });
  }
  const projects = (facets?.projects || []).map(p => ({ id: `project-${p.code}`, label: p.code, hint: `${DIVISION_NAMES[p.division] || p.division} · ${p.count} file${p.count === 1 ? '' : 's'}`, division: null, type: null, project: p.code }));
  return { main, projects };
}

function TypeBadge({ type }: { type: string }) {
  return <span className={`doc-type doc-type-${type.toLowerCase()}`} aria-hidden="true">{type}</span>;
}

export default function DocumentWorkspace({ backend, profile, division, sampleMode, onChanged, tone = 'company', onNewFieldReport }: {
  backend: Backend; profile: Profile; division: Division | null; sampleMode: boolean; onChanged: () => void; tone?: HeroTone;
  onNewFieldReport?: () => void;
}) {
  const { timeZone } = useCountryContext();
  const when = (iso: string) => formatViewerDate(iso, timeZone, false);
  const [reader, setReader] = useState<DocumentRow | null>(null);
  const profileKey = profile.real_person_id || profile.id;
  const preference = `xelra-documents:${profileKey}:${division || 'all'}`;
  const [filters, setFilters] = useState(() => {
    try {
      const saved = JSON.parse(store.get(preference) || '{}') as { search?: string; status?: string; library?: string };
      // A link such as "Engineering documents →" opens that library directly.
      const linked = new URLSearchParams(location.search).get('library');
      return { search: linked ? '' : String(saved.search || '').slice(0, 200), status: linked ? 'all' : STATUSES.includes(saved.status || '') ? saved.status! : 'all', library: String(linked || saved.library || 'all') };
    } catch { return { search: '', status: 'all', library: 'all' }; }
  });
  const [search, setSearch] = useState(filters.search), [offset, setOffset] = useState(0), [selected, setSelected] = useState(() => new URLSearchParams(location.search).get('document') || ''), [error, setError] = useState(''), [message, setMessage] = useState('');
  const [view, setView] = useState<'list' | 'grid'>(() => store.get(`${preference}:view`) === 'grid' ? 'grid' : 'list');
  const composeKey = `xelra-documents-compose:${profileKey}`;
  const [composing, setComposing] = useState(() => { try { return sessionStorage.getItem(composeKey) === '1'; } catch { return false; } });
  const [templatesOpen, setTemplatesOpen] = useState(() => { try { return sessionStorage.getItem(`${composeKey}:catalogue`) === '1'; } catch { return false; } });
  const [templateSeed, setTemplateSeed] = useState<{ id: string; outline: string } | null>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(`${composeKey}:template`) || 'null') as { id?: unknown; outline?: unknown } | null;
      if (!saved || typeof saved.id !== 'string' || typeof saved.outline !== 'string' || !DOCUMENT_TEMPLATES.some(template => template.id === saved.id)) return null;
      validateDocumentContent(saved.outline);
      return { id: saved.id, outline: saved.outline };
    } catch { return null; }
  });
  const composer = useRef<HTMLDivElement>(null), focusComposer = useRef(false);
  useEffect(() => { try { sessionStorage.setItem(composeKey, composing ? '1' : '0'); } catch { /* tab storage unavailable */ } }, [composeKey, composing]);
  useEffect(() => {
    try { sessionStorage.setItem(`${composeKey}:catalogue`, templatesOpen ? '1' : '0'); sessionStorage.setItem(`${composeKey}:template`, JSON.stringify(templateSeed)); }
    catch { /* The form and outline each report their own draft storage status. */ }
  }, [composeKey, templatesOpen, templateSeed]);
  useEffect(() => { if (focusComposer.current && composing) { composer.current?.querySelector<HTMLInputElement>('[name="p_title"]')?.focus(); focusComposer.current = false; } }, [composing, templateSeed]);
  useEffect(() => { const timer = setTimeout(() => { setFilters(f => ({ ...f, search })); setOffset(0); }, 250); return () => clearTimeout(timer); }, [search]);
  useEffect(() => { store.set(preference, JSON.stringify(filters)); }, [preference, filters]);

  const facets = useRpc<Facets>(backend, 'document_facets');
  const libs = libraries(profile, facets.data);
  const all = [...libs.main, ...libs.projects];
  const library = all.find(l => l.id === filters.library) || libs.main[0];
  const list = useRpc<Page>(backend, 'document_library', {
    p_search: filters.search, p_status: filters.status, p_division: library.division ?? (library.type || library.project || !profile.permissions.includes('documents.read') ? null : division), p_type: library.type, p_project: library.project, p_offset: offset,
  });
  const refresh = () => { list.reload(); facets.reload(); onChanged(); };
  const choose = (id: string) => { setFilters(f => ({ ...f, library: id })); setOffset(0); setSelected(''); };
  const countFor = (l: Library) => {
    const f = facets.data; if (!f) return undefined;
    if (l.type) return f.types[l.type] || 0;
    if (l.division) return f.divisions[l.division] || 0;
    if (l.project) return f.projects.find(p => p.code === l.project)?.count || 0;
    return f.total;
  };
  const canCreate = profile.permissions.includes('documents.create') && !profile.impersonation?.active;
  const activeTemplate = DOCUMENT_TEMPLATES.find(template => template.id === templateSeed?.id);
  const templateDefaults = activeTemplate && templateSeed ? templateDraft(activeTemplate, templateSeed.outline) : null;
  const items = list.data?.items || [];
  const readOnly = Boolean(profile.impersonation?.active);

  const actions = (d: DocumentRow): ReactNode => <>
    {d.has_file && <button type="button" onClick={() => setReader(d)}>Read document</button>}
    <button data-document-open type="button" onClick={() => setSelected(d.id)}>View history</button>
    {!sampleMode && d.has_file && <button type="button" onClick={() => void downloadFile(d.id).catch((e: Error) => setError(e.message))}>Download</button>}
    {!readOnly && sampleMode && d.can_manage && <LocalDocumentFile backend={backend} profile={profile} document={d} onSaved={refresh} />}
    {!readOnly && !sampleMode && d.can_manage && d.status === 'draft' && <button type="button" onClick={() => setSelected(d.id)}>Attach or replace file</button>}
    {!readOnly && d.can_manage && d.status === 'draft' && <Action backend={backend} name="submit_document" args={{ p_id: d.id }} onDone={refresh}>Submit for review</Action>}
    {!readOnly && d.can_release && d.status === 'in_review' && <Action backend={backend} name="release_document" args={{ p_id: d.id }} onDone={refresh}>Release</Action>}
    {!readOnly && d.can_manage && d.status === 'released' && <Action backend={backend} name="create_document_revision" args={{ p_id: d.id }} onDone={refresh}>Create revision</Action>}
    {!readOnly && d.can_manage && ['draft', 'in_review'].includes(d.status) && <Action backend={backend} name="withdraw_document" args={{ p_id: d.id }} onDone={refresh}>Withdraw</Action>}
  </>;

  const projectFolders = facets.data?.projects.length || 0;
  return <>
  {reader && <DocumentReader document={reader} profile={profile} preview={sampleMode} onClose={() => setReader(null)}
    detail={<DocumentHistory backend={backend} profile={profile} id={reader.id} onChanged={refresh} onClose={() => setReader(null)} />} />}
  <PageHero tone={tone} eyebrow={division === 'ENG' ? 'Engineering' : division === 'AMG' ? 'Asset Management' : 'Work'}
    title="Documents" className="is-calm"
    onRefresh={refresh} refreshing={list.loading || facets.loading} />
  {facets.data && <FigureRow items={[
    { label: 'You can open', value: facets.data.total },
    { label: 'Awaiting review', value: facets.data.awaiting_review, alert: facets.data.awaiting_review > 0 },
    { label: 'Policies', value: facets.data.types.POL || 0 },
    { label: 'Project folders', value: projectFolders },
  ]} />}
  <div className="doc-portal is-calm">
    <nav className="doc-libraries" aria-label="Document libraries">
      <label className="doc-library-select">Library or project<select value={library.id} onChange={event => choose(event.target.value)}>
        <optgroup label="Libraries">{libs.main.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}</optgroup>
        {libs.projects.length > 0 && <optgroup label="Project files">{libs.projects.map(l => <option key={l.id} value={l.id}>{l.label} - {l.hint}</option>)}</optgroup>}
      </select></label>
      <div className="doc-library-list">
      <p className="doc-libraries-label">Libraries</p>
      {libs.main.map(l => <LibraryButton key={l.id} library={l} active={library.id === l.id} count={countFor(l)} onClick={() => choose(l.id)} />)}
      {libs.projects.length > 0 && <>
        <p className="doc-libraries-label">{profile.principal === 'client' ? 'Your projects' : 'Project & client files'}</p>
        {libs.projects.map(l => <LibraryButton key={l.id} library={l} active={library.id === l.id} count={countFor(l)} onClick={() => choose(l.id)} />)}
      </>}
      </div>
      {!!facets.data?.awaiting_review && <button type="button" className="doc-review-pill" onClick={() => { setFilters(f => ({ ...f, status: 'in_review' })); setOffset(0); }}>
        <strong>{facets.data.awaiting_review}</strong> awaiting review
      </button>}
    </nav>

    <div className="doc-main">
      <section className="doc-toolbar x-glass" aria-label="Find documents">
        <div className="doc-toolbar-head">
          <div>
            <p className="eyebrow">{library.project ? 'Project files' : library.type === 'POL' ? 'Company' : 'Library'}</p>
            <h2>{library.label}</h2>
            <p className="muted">{library.hint}{list.data ? ` · ${items.length}${list.data.has_more ? '+' : ''} shown` : ''}</p>
          </div>
          <div className="doc-toolbar-actions">
            <div className="doc-view-toggle" role="group" aria-label="Document view">
              <button type="button" aria-pressed={view === 'grid'} onClick={() => { setView('grid'); store.set(`${preference}:view`, 'grid'); }}>Grid</button>
              <button type="button" aria-pressed={view === 'list'} onClick={() => { setView('list'); store.set(`${preference}:view`, 'list'); }}>List</button>
            </div>
            <button type="button" aria-expanded={templatesOpen} onClick={() => setTemplatesOpen(open => !open)}>{templatesOpen ? 'Close templates' : 'Browse templates'}</button>
            {onNewFieldReport && <button type="button" onClick={onNewFieldReport}>New field report</button>}
            {canCreate && <button type="button" className="primary" aria-expanded={composing} onClick={() => setComposing(v => !v)}>{composing ? 'Close new document' : 'New document'}</button>}
          </div>
        </div>
        <div className="doc-filters">
          <label className="doc-search">Find by number or title<input type="search" maxLength={200} value={search} onChange={e => setSearch(e.target.value)} placeholder="DRN-ENG-P014… or a title" /></label>
          <label>Document status<select value={filters.status} onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setOffset(0); }}>{options(STATUSES).map(o => <option key={o.value} value={o.value}>{statusLabel(o.value)}</option>)}</select></label>
        </div>
      </section>

      {templatesOpen && <DocumentTemplates profileId={profileKey} onUse={canCreate ? (template, outline) => {
        validateDocumentContent(outline);
        setTemplateSeed({ id: template.id, outline }); setComposing(true); setTemplatesOpen(false); focusComposer.current = true;
        setMessage(`${template.title} draft opened. Any saved draft edits have been preserved.`);
      } : undefined} />}

      {canCreate && composing && <div ref={composer}><RpcForm key={templateSeed?.id || 'blank'} initialKey={templateSeed ? `template:${templateSeed.id}` : ''} backend={backend} profile={profile} name="create_document" title="Create document draft" submit="Create draft" fields={[
        { ...DivisionField(profile), value: library.division || division || profile.divisions[0] }, { name: 'p_project', label: 'Project', value: library.project || '' },
        { name: 'p_type', label: 'Document type', options: Object.entries(DOC_TYPES).map(([value, label]) => ({ value, label: `${label} · ${value}` })), required: true, value: templateDefaults?.p_type || library.type || 'RPT' },
        { name: 'p_title', label: 'Title', required: true, value: templateDefaults?.p_title }, { name: 'p_excerpt', label: 'Excerpt', type: 'textarea', value: templateDefaults?.p_excerpt },
      ]} build={v => { validateDocumentExcerpt(v.p_excerpt); return { ...v, p_project: v.p_project && v.p_project !== 'CORP' ? v.p_project : null }; }} onSaved={() => { setOffset(0); setMessage('Draft created. Attach the file, then submit it for review.'); refresh(); }}>
        {activeTemplate && <div className="actions"><p className="muted">Starting point: {activeTemplate.title}. The selected division and project still determine this document’s scope.</p><button type="button" onClick={() => { focusComposer.current = true; setTemplateSeed(null); }}>Use blank document</button></div>}
        {activeTemplate && templateSeed && <button type="button" onClick={() => void downloadDocx(`${activeTemplate.id}-draft`, activeTemplate.title, templateSeed.outline).catch(error => setError((error as Error).message))}>Download full branded DOCX</button>}
        <p className="muted">The excerpt is a summary limited to 4 KB. The full document is kept separately. Attach the branded DOCX to the numbered draft before review.</p>
      </RpcForm></div>}

      <LoadState {...list} />{error && <p role="alert" className="error">{error}</p>}{message && <p role="status" className="notice">{message}</p>}
      {list.error && <button onClick={list.reload}>Retry document list</button>}

      {view === 'grid' ? (
        <section className="document-grid" aria-label="Document grid">
          {items.map(d => (
            <article className={`document-card x-glass${selected === d.id ? ' is-selected' : ''}`} key={d.id}>
              <header>
                <TypeBadge type={typeOf(d)} />
                <span className={`status ${d.status}`}>{statusLabel(d.status)}</span>
              </header>
              <h3>{d.title}</h3>
              <p className="doc-meta"><span className="code">{d.doc_no}</span></p>
              <p className="doc-meta muted">
                <span className={`doc-division doc-division-${d.division.toLowerCase()}`}>{DIVISION_NAMES[d.division]}</span>
                {' · '}<CountryChip country={d.country_code} />
                {d.project && d.project !== 'CORP' && <> · {d.project}</>}
                {d.created_at && <> · {when(d.created_at)}</>}
                {DOC_TYPES[typeOf(d)] && <> · {DOC_TYPES[typeOf(d)]}</>}
              </p>
              <div className="actions">
                {d.has_file && <button type="button" onClick={() => setReader(d)}>Read document</button>}
                <button data-document-open type="button" onClick={() => setSelected(d.id)}>Open</button>
                {!sampleMode && d.has_file && <button type="button" onClick={() => void downloadFile(d.id).catch((e: Error) => setError(e.message))}>Download</button>}
                {!readOnly && d.can_manage && d.status === 'draft' && <Action backend={backend} name="submit_document" args={{ p_id: d.id }} onDone={refresh}>Submit for review</Action>}
                {!readOnly && d.can_release && d.status === 'in_review' && <Action backend={backend} name="release_document" args={{ p_id: d.id }} onDone={refresh}>Release</Action>}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Scrollable records" onKeyDown={event => {
          if (!['j', 'k'].includes(event.key) || (event.target instanceof HTMLElement && event.target.matches('input,select,textarea'))) return;
          const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-document-open]')];
          const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
          buttons[Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'j' ? 1 : -1)))]?.focus(); event.preventDefault();
        }}><table><thead><tr><th>Document</th><th>Title</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {items.map(d => <tr key={d.id}>
            <td><div className="doc-cell"><TypeBadge type={typeOf(d)} /><button className="code" onClick={() => void navigator.clipboard.writeText(d.doc_no).then(() => setMessage('Document number copied.')).catch(() => setError('Copy is unavailable in this browser.'))}>{d.doc_no}</button></div></td>
            <td><span className="doc-title">{d.title}</span><br /><small>{DIVISION_NAMES[d.division]} · <CountryChip country={d.country_code} />{d.project && d.project !== 'CORP' ? ` · ${d.project}` : ''}{d.created_at ? ` · ${when(d.created_at)}` : ''}</small></td>
            <td><span className={`status ${d.status}`}>{statusLabel(d.status)}</span></td>
            <td><div className="action-stack">{actions(d)}</div></td>
          </tr>)}
        </tbody></table></div>
      )}
      {!list.loading && !list.error && !items.length && <div className="empty x-glass">
        <h3>No documents here yet.</h3>
        <p>{filters.search || filters.status !== 'all' ? 'Try clearing the search or status filter.' : canCreate ? 'Use New document to start a numbered draft in this library.' : 'Documents appear here once they are released to you.'}</p>
        {!filters.search && filters.status === 'all' && <><p>Browse templates for Engineering reports, Asset Management decision packs and draft policies, or open the operating reference library for procedures and catalogues.</p><p className="muted">Draft → controlled review → authorised release → revision history. Policy adoption and specialist acceptance remain separate.</p><button type="button" onClick={() => setTemplatesOpen(true)}>Find a starting template</button></>}
      </div>}
      {(offset > 0 || list.data?.has_more) && <div className="actions"><button disabled={list.loading || !offset} onClick={() => { setOffset(n => Math.max(0, n - 50)); setSelected(''); }}>Previous documents</button>
        <span>Page {offset / 50 + 1}</span><button disabled={list.loading || !list.data?.has_more} onClick={() => { setOffset(n => n + 50); setSelected(''); }}>Next documents</button></div>}
      {selected && <DocumentHistory key={selected} backend={backend} profile={profile} id={selected} onChanged={refresh} onClose={() => setSelected('')} onRead={setReader} />}
    </div>
  </div>
  </>;
}

function LibraryButton({ library, active, count, onClick }: { library: Library; active: boolean; count?: number; onClick: () => void }) {
  return <button type="button" className="doc-library" aria-current={active ? 'true' : undefined} onClick={onClick}>
    <span className={`doc-library-icon ${library.project ? 'is-project' : library.type === 'POL' ? 'is-policy' : library.division ? `is-${library.division.toLowerCase()}` : 'is-all'}`} aria-hidden="true" />
    <span className="doc-library-text"><strong>{library.label}</strong><small>{library.hint}</small></span>
  </button>;
}
