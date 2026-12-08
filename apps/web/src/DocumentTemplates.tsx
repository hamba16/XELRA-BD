import { lazy, Suspense, useEffect, useId, useRef, useState, type RefObject } from 'react';
import {
  DOCUMENT_EXCERPT_BYTES, DOCUMENT_TEMPLATES, TEMPLATE_CATEGORIES, documentExcerptBytes,
  filterDocumentTemplates, templateOutline, templateOutlineStorageKey, type DocumentTemplate,
} from './document-templates';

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

function downloadOutline(template: DocumentTemplate, content: string, format: 'md' | 'txt', blank: boolean): void {
  const blob = new Blob([content], { type: format === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${template.id}-${blank ? 'blank-template' : 'draft'}.${format}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DocumentTemplates({ profileId, onUse }: {
  profileId: string; onUse?: (template: DocumentTemplate, outline: string) => void;
}) {
  const storageKey = `xelra-document-template-catalogue:${profileId}`;
  const [filters, setFilters] = useState(() => preferences(storageKey));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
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
  const download = (template: DocumentTemplate, content: string, format: 'md' | 'txt', blank: boolean) => {
    try { downloadOutline(template, content, format, blank); setError(''); setMessage(`${blank ? 'Blank template' : 'Edited outline'} download started.`); }
    catch { setError('The download could not start. Copy the outline text or try again.'); }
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
      <p>Start with a blank outline, adapt it to the work, and download it as Markdown or text. Creating a numbered draft uses your existing document permissions.</p>
      <div className="doc-filters">
        <label className="doc-search">Search templates<input type="search" value={filters.query} maxLength={200} placeholder="Inspection, handover, minutes…" onChange={event => setFilters(current => ({ ...current, query: event.target.value }))} /></label>
        <label>Template category<select value={filters.category} onChange={event => setFilters(current => ({ ...current, category: event.target.value }))}>
          <option value="all">All categories</option>{TEMPLATE_CATEGORIES.map(category => <option key={category} value={category}>{category}</option>)}
        </select></label>
      </div>
      <p className="muted" role="status">{templates.length} of {DOCUMENT_TEMPLATES.length} templates</p>
      {(filters.query || filters.category !== 'all') && <button type="button" onClick={() => setFilters(current => ({ ...current, query: '', category: 'all' }))}>Clear template filters</button>}
    </div>

    {selected && <TemplateEditor key={`${profileId}:${selected.id}`} template={selected} profileId={profileId} headingRef={editorHeading} onUse={onUse} onDownload={download}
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
          <button type="button" aria-label={`Edit outline for ${template.title} template`} aria-pressed={selected?.id === template.id} onClick={() => {
            if (filters.selected === template.id) editorHeading.current?.focus();
            else { shouldFocusEditor.current = true; setFilters(current => ({ ...current, selected: template.id })); }
          }}>Edit outline</button>
          <button type="button" aria-label={`Download blank ${template.title} template`} onClick={() => download(template, templateOutline(template), 'md', true)}>Download blank</button>
        </div>
      </li>)}
    </ul>
    {!templates.length && <div className="empty"><h3>No matching templates</h3><p>Try a different search or clear the category filter.</p></div>}
  </section>;
}

function TemplateEditor({ template, profileId, headingRef, onUse, onDownload, onClose }: {
  template: DocumentTemplate; profileId: string; headingRef: RefObject<HTMLHeadingElement | null>;
  onUse?: (template: DocumentTemplate, outline: string) => void;
  onDownload: (template: DocumentTemplate, content: string, format: 'md' | 'txt', blank: boolean) => void;
  onClose: () => void;
}) {
  const storageKey = templateOutlineStorageKey(profileId, template.id);
  const [outline, setOutline] = useState(() => {
    try { return sessionStorage.getItem(storageKey) ?? templateOutline(template); }
    catch { return templateOutline(template); }
  });
  const [saved, setSaved] = useState('');
  const [format, setFormat] = useState<'md' | 'txt'>('md');
  const editorId = useId();
  const bytes = documentExcerptBytes(outline);
  const tooLong = bytes > DOCUMENT_EXCERPT_BYTES;
  useEffect(() => {
    try { sessionStorage.setItem(storageKey, outline); setSaved('Outline saved in this tab for your profile.'); }
    catch { setSaved('Outline could not be saved in this tab. Download it before leaving.'); }
  }, [storageKey, outline]);
  return <section className="form-panel" aria-labelledby={`${editorId}-heading`}>
    <div className="section-heading"><h3 id={`${editorId}-heading`} ref={headingRef} tabIndex={-1}>{template.title} outline</h3><button type="button" onClick={onClose}>Close outline</button></div>
    <p>{template.description}</p>
    <label>Editable template outline<textarea value={outline} rows={18} aria-describedby={`${editorId}-help ${editorId}-size`} onChange={event => setOutline(event.target.value)} /></label>
    <p id={`${editorId}-help`} className="muted">Plain text with Markdown headings. Replace the bracketed prompts with verified details. Download a copy for your document file.</p>
    <p id={`${editorId}-size`} className={tooLong ? 'error' : 'muted'}>{bytes.toLocaleString()} / {DOCUMENT_EXCERPT_BYTES.toLocaleString()} bytes for the draft excerpt.{tooLong ? ' Shorten the outline to use it as an excerpt, or download the full outline.' : ''}</p>
    <div className="actions">
      <label>Outline download format<select value={format} onChange={event => setFormat(event.target.value === 'txt' ? 'txt' : 'md')}><option value="md">Markdown (.md)</option><option value="txt">Plain text (.txt)</option></select></label>
      <button type="button" onClick={() => onDownload(template, outline, format, false)}>Download edited outline</button>
      {onUse && <button type="button" className="primary" disabled={tooLong || !outline.trim()} onClick={() => onUse(template, outline)}>Use template</button>}
    </div>
    {onUse ? <p className="muted">Use template fills the title, type and excerpt of a new draft. If this template already has a draft, its saved edits are resumed. Attach a supported document file before submitting for review.</p>
      : <p className="muted">You can edit and download these blank resources. This profile cannot create document drafts.</p>}
    <p role="status" className="muted">{saved}</p>
  </section>;
}
