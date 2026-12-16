import { lazy, Suspense, useEffect, useId, useRef, useState, type RefObject } from 'react';
import {
  DOCUMENT_EXCERPT_BYTES, DOCUMENT_TEMPLATES, TEMPLATE_CATEGORIES, documentExcerptBytes,
  filterDocumentTemplates, templateOutline, templateOutlineStorageKey, type DocumentTemplate,
} from './document-templates';
import { DocumentPreview } from './DocumentPreview';
import { downloadDocx } from './document-docx';
import { DOCUMENT_CONTENT_LIMIT } from './document-content';

const ReferenceLibrary = lazy(() => import('./ReferenceLibrary'));
interface CataloguePreferences { query: string; category: string; selected: string; mode: 'documents' | 'reference' }
function preferences(key: string): CataloguePreferences {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || '{}') as Partial<CataloguePreferences>;
    return {
      query: typeof saved.query === 'string' ? saved.query.slice(0, 200) : '',
      category: TEMPLATE_CATEGORIES.some(category => category === saved.category) ? saved.category! : 'all',
      selected: DOCUMENT_TEMPLATES.some(template => template.id === saved.selected) ? saved.selected! : '',
      mode: saved.mode === 'reference' ? 'reference' : 'documents',
    };
  } catch { return { query: '', category: 'all', selected: '', mode: 'documents' }; }
}

export default function DocumentTemplates({ profileId, onUse }: {
  profileId: string; onUse?: (template: DocumentTemplate, outline: string) => void;
}) {
  const storageKey = `xelra-document-template-catalogue:${profileId}`;
  const [filters, setFilters] = useState(() => preferences(storageKey));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const headingId = useId();
  const editorHeading = useRef<HTMLHeadingElement>(null);
  const shouldFocusEditor = useRef(false);
  useEffect(() => {
    try { sessionStorage.setItem(storageKey, JSON.stringify(filters)); }
    catch { /* The editor reports separately if an outline cannot be preserved. */ }
  }, [storageKey, filters]);
  useEffect(() => {
    if (shouldFocusEditor.current) { editorHeading.current?.focus(); shouldFocusEditor.current = false; }
  }, [filters.selected, filters.mode]);
  const templates = filterDocumentTemplates(filters.query, filters.category);
  const selected = DOCUMENT_TEMPLATES.find(template => template.id === filters.selected);
  const download = async (template: DocumentTemplate, content: string, blank: boolean) => {
    setDownloading(true); setError('');
    try { await downloadDocx(`${template.id}-${blank ? 'blank-template' : 'draft'}`, template.title, content); setMessage('Branded Word document download started.'); }
    catch (error) { setError((error as Error).message); }
    finally { setDownloading(false); }
  };

  const navigation = <div className="calm-segmented" role="group" aria-label="Template resources"><button type="button" aria-pressed={filters.mode === 'documents'} onClick={() => setFilters(current => ({ ...current, mode: 'documents' }))}>Document outlines</button><button type="button" aria-pressed={filters.mode === 'reference'} onClick={() => setFilters(current => ({ ...current, mode: 'reference' }))}>Operating reference library</button></div>;
  if (filters.mode === 'reference') return <div className="calm-page">{navigation}<Suspense fallback={<p role="status">Loading reference library…</p>}><ReferenceLibrary key={profileId} profileId={profileId} onDocumentTemplate={id => {
    shouldFocusEditor.current = true; setFilters(current => ({ ...current, selected: id, category: 'Policy drafts', query: '', mode: 'documents' }));
  }} /></Suspense></div>;
  return <section className="calm-page" aria-labelledby={headingId}>
    {navigation}
    <div className="doc-toolbar">
      <p className="eyebrow">Document hub</p>
      <h2 id={headingId}>Templates</h2>
      <p>Preview a Dreniak Limited document, complete its guidance and download an editable Word file. Creating a numbered draft uses your existing document permissions.</p>
      <div className="doc-filters">
        <label className="doc-search">Search templates<input type="search" value={filters.query} maxLength={200} placeholder="Inspection, handover, minutes…" onChange={event => setFilters(current => ({ ...current, query: event.target.value }))} /></label>
        <label>Template category<select value={filters.category} onChange={event => setFilters(current => ({ ...current, category: event.target.value }))}>
          <option value="all">All categories</option>{TEMPLATE_CATEGORIES.map(category => <option key={category} value={category}>{category}</option>)}
        </select></label>
      </div>
      <p className="muted" role="status">{templates.length} of {DOCUMENT_TEMPLATES.length} templates</p>
      {(filters.query || filters.category !== 'all') && <button type="button" onClick={() => setFilters(current => ({ ...current, query: '', category: 'all' }))}>Clear template filters</button>}
    </div>

    {selected && <TemplateEditor key={`${profileId}:${selected.id}`} template={selected} profileId={profileId} headingRef={editorHeading} onUse={onUse} onDownload={download} downloading={downloading}
      onClose={() => setFilters(current => ({ ...current, selected: '' }))} />}

    {error && <p className="error" role="alert">{error}</p>}
    {message && <p className="notice" role="status">{message}</p>}
    <ul className="catalogue-list" aria-label="Document templates">
      {templates.map(template => <li className="catalogue-row" key={template.id}>
        <div className="catalogue-copy">
        <p className="eyebrow">{template.category} · {template.type}</p>
        <h3>{template.title}</h3>
        <p>{template.description}</p>
        </div>
        <div className="actions">
          <button type="button" aria-label={`Preview and edit ${template.title} template`} aria-pressed={selected?.id === template.id} onClick={() => {
            if (filters.selected === template.id) editorHeading.current?.focus();
            else { shouldFocusEditor.current = true; setFilters(current => ({ ...current, selected: template.id })); }
          }}>Preview and edit</button>
          <button type="button" disabled={downloading} aria-label={`Download blank ${template.title} template`} onClick={() => void download(template, templateOutline(template), true)}>Download blank</button>
        </div>
      </li>)}
    </ul>
    {!templates.length && <div className="empty"><h3>No matching templates</h3><p>Try a different search or clear the category filter.</p></div>}
  </section>;
}

function TemplateEditor({ template, profileId, headingRef, onUse, onDownload, onClose, downloading }: {
  template: DocumentTemplate; profileId: string; headingRef: RefObject<HTMLHeadingElement | null>;
  onUse?: (template: DocumentTemplate, outline: string) => void;
  onDownload: (template: DocumentTemplate, content: string, blank: boolean) => Promise<void>;
  downloading: boolean;
  onClose: () => void;
}) {
  const storageKey = templateOutlineStorageKey(profileId, template.id);
  const [outline, setOutline] = useState(() => {
    try { return sessionStorage.getItem(storageKey) ?? templateOutline(template); }
    catch { return templateOutline(template); }
  });
  const [saved, setSaved] = useState('');
  const editorId = useId();
  const bytes = documentExcerptBytes(outline);
  const tooLong = bytes > DOCUMENT_CONTENT_LIMIT;
  useEffect(() => {
    try { sessionStorage.setItem(storageKey, outline); setSaved('Outline saved in this tab for your profile.'); }
    catch { setSaved('Outline could not be saved in this tab. Download it before leaving.'); }
  }, [storageKey, outline]);
  return <section className="form-panel" aria-labelledby={`${editorId}-heading`}>
    <div className="section-heading"><h3 id={`${editorId}-heading`} ref={headingRef} tabIndex={-1}>{template.title} document</h3><button type="button" onClick={onClose}>Close document</button></div>
    <p>{template.description}</p>
    <details className="document-content-editor"><summary>Edit document content</summary>
      <label htmlFor={`${editorId}-content`}>Document content</label><textarea id={`${editorId}-content`} value={outline} rows={18} aria-describedby={`${editorId}-help ${editorId}-size`} onChange={event => setOutline(event.target.value)} />
      <p id={`${editorId}-help`} className="muted">Replace bracketed prompts with verified details. Duplicate table rows for additional items and explain any fields marked not applicable. Headings, lists and tables become editable Word formatting.</p>
    </details>
    <p id={`${editorId}-size`} className={tooLong ? 'error' : 'muted'}>{bytes.toLocaleString()} bytes in the full document.{tooLong ? ' Maximum 256 KB. Split the document before continuing.' : bytes > DOCUMENT_EXCERPT_BYTES ? ' A short catalogue summary will be used for the 4 KB excerpt; the DOCX keeps the complete content.' : ''}</p>
    <div className="actions">
      <button type="button" disabled={downloading || tooLong || !outline.trim()} onClick={() => void onDownload(template, outline, false)}>{downloading ? 'Preparing DOCX…' : 'Download DOCX'}</button>
      <button type="button" disabled={downloading} onClick={() => {
        if (outline === templateOutline(template) || window.confirm('Replace this working copy with the latest blank template? Download your current edits first if you need to keep them.')) setOutline(templateOutline(template));
      }}>Reset to latest template</button>
      {onUse && <button type="button" className="primary" disabled={tooLong || !outline.trim()} onClick={() => onUse(template, outline)}>Use template</button>}
    </div>
    {onUse ? <p className="muted">Use template opens the document metadata and keeps the complete working copy. Saved draft edits are resumed. Download the branded DOCX and attach it to the numbered draft before review.</p>
      : <p className="muted">You can edit and download these blank resources. This profile cannot create document drafts.</p>}
    <p role="status" className="muted">{saved}</p>
    <DocumentPreview title={template.title} content={outline} />
  </section>;
}
