import { useEffect, useRef, useState, type ReactNode } from 'react';
import { readPrivateFileWithName, type DocumentRow, type Profile } from './data';
import { LocalFileStore } from './local-files';
import { Reader } from './archetypes';

export const fileSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
export default function DocumentReader({ document: record, profile, preview, onClose, detail, kind = 'document' }: {
 document: DocumentRow; profile: Profile; preview: boolean; onClose: () => void; detail?: ReactNode; kind?: 'document' | 'field';
}) {
 const dialog = useRef<HTMLDialogElement>(null);
 const [file, setFile] = useState<{ url: string; type: string; name: string; size: number } | null>(null);
 const [error, setError] = useState(''), [notice, setNotice] = useState('');
 const [zoom, setZoom] = useState(1), [fit, setFit] = useState(true), [details, setDetails] = useState(false), [retry, setRetry] = useState(0);
 useEffect(() => {
  const trigger = window.document.activeElement as HTMLElement | null;
  const panel = dialog.current; panel?.showModal();
  return () => { panel?.close(); trigger?.focus(); };
 }, []);
 useEffect(() => {
  let current = true, objectUrl = '';
  const controller = new AbortController(); setFile(null); setError('');
  void (async () => {
   try {
    const saved = preview ? await new LocalFileStore(profile.id).get(record.id) : null;
    if (preview && !saved) throw Error('The local file is unavailable in this profile. Attach it again from the document list.');
    const loaded = saved ? { blob: saved.blob, name: saved.name } : await readPrivateFileWithName(record.id, kind, controller.signal);
    if (!current) return;
    objectUrl = URL.createObjectURL(loaded.blob);
    setFile({ url: objectUrl, type: loaded.blob.type, name: loaded.name, size: loaded.blob.size });
   } catch (failure) { if (current) setError(failure instanceof Error ? failure.message : 'The file could not be opened. Try again.'); }
  })();
  return () => { current = false; controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
 }, [record.id, profile.id, preview, retry, kind]);
 const isImage = !!file && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
 const pdf = file?.type === 'application/pdf';
 const changeZoom = (amount: number) => { setFit(false); setZoom(value => Math.max(.5, Math.min(3, value + amount))); };
 return <dialog ref={dialog} className="reader-dialog glass-overlay" aria-label={`Preview ${record.title}`} onCancel={onClose} onKeyDown={event => {
  if (!isImage || (event.target instanceof HTMLElement && event.target.matches('input,textarea,select'))) return;
  if (['+', '=', '-', '0'].includes(event.key)) { event.preventDefault(); if (event.key === '0') setFit(true); else changeZoom(event.key === '-' ? -.25 : .25); }
 }}>
  <Reader detail={details ? detail : undefined} toolbar={<header className="viewer-toolbar lg">
   <div><nav aria-label="Document breadcrumb">{record.project || 'Documents'} / {record.doc_no}</nav><strong>{record.title}</strong><small>{kind === 'document' ? `Revision ${record.revision} · ${record.status.replaceAll('_', ' ')}` : 'Field report attachment'}{file && ` · ${fileSize(file.size)} · ${file.name}`}</small></div>
   {detail && <button type="button" aria-expanded={details} onClick={() => setDetails(value => !value)}>Details and comments</button>}
   {file && <a className="reader-download" href={file.url} download={file.name}>Download</a>}
   <button type="button" onClick={() => { void navigator.clipboard.writeText(record.doc_no).then(() => setNotice('Document number copied.')).catch(() => setNotice('Copy is unavailable in this browser.')); }}>Copy number</button>
   <button type="button" onClick={onClose}>Close preview</button>
  </header>}>
   {error ? <div className="notice error"><p role="alert">{error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Retry opening document</button></div>
    : !file ? <div className="reader-paper loading-state" role="status">Opening private document…</div>
    : isImage ? <img className="reader-paper" src={file.url} alt={record.title} style={{ width: fit ? '100%' : `${zoom * 100}%`, maxWidth: fit ? '100%' : 'none', height: 'auto' }} />
    : pdf ? <><iframe className="reader-paper reader-pdf" src={`${file.url}#page=1&zoom=page-width`} title={record.title} /><p className="reader-hint">Use the PDF toolbar to search, change page or zoom. If your browser cannot display the file, use Download.</p></>
    : <div className="reader-paper reader-fallback"><h2>Open this file in its own application</h2><p>{file.name} · {fileSize(file.size)}</p><p>Download the original Office, drawing or archive file to view it.</p><a className="reader-download" href={file.url} download={file.name}>Download {file.name}</a></div>}
   {isImage && <div className="floating-bar lg" aria-label="Document zoom"><button type="button" onClick={() => changeZoom(-.25)} disabled={!fit && zoom <= .5}>Zoom out</button><button type="button" aria-pressed={fit} onClick={() => { setFit(true); setZoom(1); }}>Fit to width</button><button type="button" onClick={() => changeZoom(.25)} disabled={!fit && zoom >= 3}>Zoom in</button><span>{fit ? 'Fit' : `${Math.round(zoom * 100)}%`}</span></div>}
   {notice && <p role="status" className="reader-notice">{notice}</p>}
  </Reader>
 </dialog>;
}
