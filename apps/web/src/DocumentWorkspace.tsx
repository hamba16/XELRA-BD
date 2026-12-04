import { lazy, Suspense, useEffect, useState } from 'react';
import { downloadFile, type Backend, type Division, type DocumentRow, type Profile } from './data';
import { Action, DivisionField, LoadState, RpcForm, options, useRpc } from './workflow-ui';
import DocumentHistory from './DocumentHistory';
import DocumentUpload from './DocumentUpload';
import LocalDocumentFile from './LocalDocumentFile';
import { EmptyState } from './design/EmptyState';
const DocumentReader = lazy(() => import('./DocumentReader'));

interface Page { items: DocumentRow[]; has_more: boolean }
export default function DocumentWorkspace({ backend, profile, division, preview, onChanged }: {
  backend: Backend; profile: Profile; division: Division | null; preview: boolean; onChanged: () => void;
}) {
  const preference = `xelra-documents:${profile.id}:${division || 'all'}`;
  const [filters, setFilters] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem(preference) || '{}') as { search?: string; status?: string }; return { search: String(saved.search || '').slice(0, 200), status: ['draft', 'in_review', 'released', 'superseded', 'withdrawn'].includes(saved.status || '') ? saved.status! : 'all' }; }
    catch { return { search: '', status: 'all' }; }
  });
  const [search, setSearch] = useState(filters.search), [offset, setOffset] = useState(0), [selected, setSelected] = useState(() => new URLSearchParams(location.search).get('document') || ''), [error, setError] = useState(''), [message, setMessage] = useState('');
  const [view, setView] = useState<'list' | 'grid'>(() => {
    try {
      return localStorage.getItem(`${preference}:view`) === 'grid' ? 'grid' : 'list';
    } catch {
      return 'list';
    }
  });
  const [foldersOpen, setFoldersOpen] = useState(false);
  const [reading, setReading] = useState<DocumentRow | null>(null);
  useEffect(() => { const timer = setTimeout(() => { setFilters(f => ({ ...f, search })); setOffset(0); }, 250); return () => clearTimeout(timer); }, [search]);
  useEffect(() => { try { localStorage.setItem(preference, JSON.stringify(filters)); } catch { setError('View preferences could not be saved on this device.'); } }, [preference, filters]);
  const list = useRpc<Page>(backend, 'document_page', { p_search: filters.search, p_status: filters.status, p_division: division, p_offset: offset });
  const refresh = () => { list.reload(); onChanged(); };
  return <div className="workflow-stack">
    <section className="matte document-portal-shell" aria-label="Document portal">
      <nav className="document-breadcrumbs" aria-label="Document library breadcrumbs">
        <button type="button" onClick={() => setFoldersOpen(false)}>Library</button>
        <span aria-hidden="true">/</span>
        <strong>{division === 'ENG' ? 'Engineering' : division === 'AMG' ? 'Asset Management' : 'Shared documents'}</strong>
      </nav>
      <div className="document-portal-toolbar">
        <button type="button" aria-pressed={foldersOpen} onClick={() => setFoldersOpen(v => !v)}>Folders</button>
        <div className="actions" aria-label="Document view">
          <button type="button" aria-pressed={view === 'list'} onClick={() => { setView('list'); try { localStorage.setItem(`${preference}:view`, 'list'); } catch {} }}>List</button>
          <button type="button" aria-pressed={view === 'grid'} onClick={() => { setView('grid'); try { localStorage.setItem(`${preference}:view`, 'grid'); } catch {} }}>Grid</button>
        </div>
      </div>
      {foldersOpen && (
        <div className="document-library-tree" role="navigation" aria-label="Document library folders">
          <button type="button" onClick={() => setSearch('')}>All documents</button>
          <button type="button" onClick={() => setFilters(f => ({ ...f, status: 'draft' }))}>Drafts</button>
          <button type="button" onClick={() => setFilters(f => ({ ...f, status: 'in_review' }))}>In review</button>
          <button type="button" onClick={() => setFilters(f => ({ ...f, status: 'released' }))}>Released</button>
        </div>
      )}
    </section>
    {profile.permissions.includes('documents.create') && <details className="document-create"><summary>Create document draft</summary><RpcForm backend={backend} profile={profile} name="create_document" title="Document details" submit="Create draft" fields={[
      { ...DivisionField(profile), value: division || profile.divisions[0] }, { name: 'p_project', label: 'Project' },
      { name: 'p_type', label: 'Document type', options: options(['RPT', 'DWG', 'LTR', 'CTR', 'QTN', 'PO', 'INV', 'MIN', 'POL']), required: true },
      { name: 'p_title', label: 'Title', required: true }, { name: 'p_excerpt', label: 'Excerpt', type: 'textarea' },
    ]} build={v => ({ ...v, p_project: v.p_project && v.p_project !== 'CORP' ? v.p_project : null })} onSaved={() => { setOffset(0); refresh(); }} /></details>}
    <div className="form-grid">
      <label>Find by number or title<input type="search" maxLength={200} value={search} onChange={e => setSearch(e.target.value)} placeholder="DRN-ENG-P014…" /></label>
      <label>Document status<select value={filters.status} onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setOffset(0); }}>{options(['all', 'draft', 'in_review', 'released', 'superseded', 'withdrawn']).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
    </div>
    <LoadState {...list} />{error && <p role="alert" className="error">{error}</p>}{message && <p role="status">{message}</p>}
    {list.error && <button onClick={list.reload}>Retry document list</button>}
    {view === 'grid' ? (
      <section className="document-grid" aria-label="Document grid">
        {(list.data?.items || []).map(d => (
          <article className="matte document-card" key={d.id}>
            <p className="eyebrow">{d.doc_no}</p>
            <h3>{d.title}</h3>
            <p><span className={`status ${d.status}`}>● {d.status.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase())}</span></p>
            <div className="actions">
              <button type="button" onClick={() => setSelected(d.id)}>View history</button>
              {d.has_file && <button type="button" onClick={() => setReading(d)}>Open preview</button>}
              {!preview && d.has_file && <button type="button" onClick={() => void downloadFile(d.id).catch((e: Error) => setError(e.message))}>Download</button>}
            </div>
          </article>
        ))}
      </section>
    ) : (
    <div className="table-wrap responsive-records" tabIndex={0} role="region" aria-label="Scrollable records" onKeyDown={event => {
      if (!['j', 'k'].includes(event.key) || (event.target instanceof HTMLElement && event.target.matches('input,select,textarea'))) return;
      const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-document-open]')];
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      buttons[Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'j' ? 1 : -1)))]?.focus(); event.preventDefault();
    }}><table role="table"><thead><tr role="row"><th scope="col" role="columnheader">Document</th><th scope="col" role="columnheader">Title</th><th scope="col" role="columnheader">Status</th><th scope="col" role="columnheader">Actions</th></tr></thead><tbody role="rowgroup">
      {(list.data?.items || []).map(d => <tr role="row" key={d.id}>
        <td role="cell"><span className="mobile-cell-label" aria-hidden="true">Document</span><button className="code" onClick={() => void navigator.clipboard.writeText(d.doc_no).then(() => setMessage('Document number copied.')).catch(() => setError('Copy is unavailable in this browser.'))}>{d.doc_no}</button></td>
        <td role="cell"><span className="mobile-cell-label" aria-hidden="true">Title</span><span className="record-value">{d.title}</span></td><td role="cell"><span className="mobile-cell-label" aria-hidden="true">Status</span><span className={`status ${d.status}`}>● {d.status.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase())}</span></td>
        <td role="cell"><span className="mobile-cell-label" aria-hidden="true">Actions</span><div className="document-row-tools">
          <button data-document-open onClick={() => setSelected(d.id)}>View history</button>
          {d.has_file && <button type="button" onClick={() => setReading(d)}>Open preview</button>}
          <details className="document-row-actions"><summary>Document actions</summary><div className="action-stack">
          {!preview && d.has_file && <button onClick={() => void downloadFile(d.id).catch((e: Error) => setError(e.message))}>Download</button>}
          {preview && d.can_manage && <LocalDocumentFile backend={backend} profile={profile} document={d} onSaved={refresh} />}
          {!preview && d.can_manage && d.status === 'draft' && <DocumentUpload profile={profile} document={d} onSaved={refresh} />}
          {d.can_manage && d.status === 'draft' && <Action backend={backend} name="submit_document" args={{ p_id: d.id }} onDone={refresh}>Submit for review</Action>}
          {d.can_release && d.status === 'in_review' && <Action backend={backend} name="release_document" args={{ p_id: d.id }} onDone={refresh}>Release</Action>}
          {d.can_manage && d.status === 'released' && <Action backend={backend} name="create_document_revision" args={{ p_id: d.id }} onDone={refresh}>Create revision</Action>}
          {d.can_manage && ['draft', 'in_review'].includes(d.status) && <Action backend={backend} name="withdraw_document" args={{ p_id: d.id }} onDone={refresh}>Withdraw</Action>}
        </div></details></div></td>
      </tr>)}
    </tbody></table></div>
    )}
    {!list.loading && !list.error && !list.data?.items.length && <EmptyState title="No documents found" body="Try another title or show documents in every status." action={{ label: 'Clear filters', onClick: () => { setSearch(''); setFilters({ search: '', status: 'all' }); setOffset(0); } }} />}
    <div className="actions"><button disabled={list.loading || !offset} onClick={() => { setOffset(n => Math.max(0, n - 50)); setSelected(''); }}>Previous documents</button>
      <span>Page {offset / 50 + 1}</span><button disabled={list.loading || !list.data?.has_more} onClick={() => { setOffset(n => n + 50); setSelected(''); }}>Next documents</button></div>
    {selected && <DocumentHistory key={selected} backend={backend} profile={profile} id={selected} onChanged={refresh} onClose={() => setSelected('')} />}
    {reading && <Suspense fallback={<p role="status">Opening reader…</p>}><DocumentReader key={`${profile.id}:${reading.id}`} document={reading} profile={profile} preview={preview} onClose={() => setReading(null)} /></Suspense>}
  </div>;
}
