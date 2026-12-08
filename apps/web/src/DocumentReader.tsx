import { useEffect, useRef, useState, type ReactNode } from 'react';
import { readPrivateFile, type DocumentRow, type Profile } from './data';
import { LocalFileStore } from './local-files';
import { Reader } from './archetypes';

export default function DocumentReader({ document: record, profile, preview, onClose, detail }: { document: DocumentRow; profile: Profile; preview: boolean; onClose: () => void; detail?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<{ url: string; type: string; name: string } | null>(null);
  const [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [zoom, setZoom] = useState(1), [page, setPage] = useState(1), [thumbnails, setThumbnails] = useState(true);
  useEffect(() => {
    const trigger = window.document.activeElement as HTMLElement | null;
    const panel = dialog.current; panel?.showModal();
    return () => { panel?.close(); trigger?.focus(); };
  }, []);
  useEffect(() => {
    let current = true, objectUrl = '';
    const controller = new AbortController();
    void (async () => {
      try {
        const saved = preview ? await new LocalFileStore(profile.id).get(record.id) : null;
        if (preview && !saved) throw Error('The local file is unavailable in this profile. Attach it again from the document list.');
        const blob = saved?.blob || await readPrivateFile(record.id, 'document', controller.signal);
        if (!current) return;
        objectUrl = URL.createObjectURL(blob);
        setFile({ url: objectUrl, type: blob.type, name: saved?.name || record.doc_no });
      } catch (failure) { if (current) setError(failure instanceof Error ? failure.message : 'The file could not be opened. Close this view and try again.'); }
    })();
    return () => { current = false; controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [record.id, record.doc_no, profile.id, preview]);
  const image = !!file && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
  const pdf = file?.type === 'application/pdf';
  const changeZoom = (amount: number) => setZoom(value => Math.max(.5, Math.min(2, value + amount)));
  return <dialog ref={dialog} role="dialog" className="reader-dialog glass-overlay" aria-label={`Preview ${record.title}`} onCancel={onClose} onKeyDown={event => {
    if (event.target instanceof HTMLInputElement) return;
    if (['+', '=', '-', '0'].includes(event.key)) { event.preventDefault(); if (event.key === '0') setZoom(1); else changeZoom(event.key === '-' ? -.25 : .25); }
    if (pdf && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); setPage(value => Math.max(1, value + (event.key === 'ArrowRight' ? 1 : -1))); }
  }}>
    <Reader detail={detail} toolbar={<header className="viewer-toolbar lg"><div><nav aria-label="Document breadcrumb">Documents / {record.doc_no}</nav><strong>{record.title}</strong><small>{record.doc_no} · Revision {record.revision}</small></div><button type="button" onClick={() => setThumbnails(value => !value)} aria-pressed={thumbnails}>Thumbnails</button>{file && <a className="reader-download" href={file.url} download={file.name}>Download</a>}<button type="button" onClick={() => { void navigator.clipboard.writeText(record.doc_no).then(() => setNotice('Document number copied.')).catch(() => setNotice('Copy is unavailable in this browser.')); }}>Copy number</button><button type="button" onClick={onClose}>Close preview</button></header>}
      thumbnails={thumbnails && <aside className="reader-thumbnails" aria-label="Document thumbnail"><button type="button" aria-label={pdf ? "1 First page, return to first page" : "1 Document, reset view"} onClick={() => { setPage(1); setZoom(1); }}>{image && file ? <img src={file.url} alt="" /> : <span>1</span>}<small>{pdf ? 'First page' : 'Document'}</small></button></aside>}>
      {error ? <p role="alert" className="notice error">{error}</p> : !file ? <div className="reader-paper loading-state" role="status">Opening private document…</div> : image ? <img className="reader-paper" src={file.url} alt={record.title} style={{ width: `${zoom * 100}%`, maxWidth: 'none' }} /> : pdf ? <iframe className="reader-paper reader-pdf" src={`${file.url}#page=${page}&zoom=${Math.round(zoom * 100)}`} title={record.title} /> : <div className="reader-paper reader-fallback"><h2>Download to read this document</h2><p>This format opens in its own application. Your file stays private.</p><a className="reader-download" href={file.url} download={file.name}>Download {file.name}</a></div>}
      {(image || pdf) && <div className="floating-bar lg" aria-label="Document zoom"><button type="button" onClick={() => changeZoom(-.25)} disabled={zoom <= .5} aria-label="Zoom out">−</button><button type="button" onClick={() => setZoom(1)} aria-label="Reset zoom">{Math.round(zoom * 100)}%</button><button type="button" onClick={() => changeZoom(.25)} disabled={zoom >= 2} aria-label="Zoom in">+</button>{pdf && <label>Page<input type="number" min={1} value={page} onChange={event => setPage(Math.max(1, Number(event.target.value) || 1))} /></label>}</div>}
      {notice && <p role="status" className="reader-notice">{notice}</p>}
    </Reader>
  </dialog>;
}
