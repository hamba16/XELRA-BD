import { useState } from 'react';
import type { Backend, DocumentRow, Profile } from './data';
import DocumentReader from './DocumentReader';
import DocumentHistory from './DocumentHistory';
import { LoadState, useRpc } from './workflow-ui';

export function DocumentAccess({ backend, profile, document, onChanged = () => {} }: { backend: Backend; profile: Profile; document: DocumentRow; onChanged?: () => void }) {
 const [open, setOpen] = useState(false), [details, setDetails] = useState(false);
 return <><div className="actions">{document.has_file && <button type="button" onClick={() => setOpen(true)}>Read {document.title}</button>}<button type="button" onClick={() => setDetails(value => !value)} aria-expanded={details}>Details · {document.doc_no}</button></div>
  {details && <DocumentHistory backend={backend} profile={profile} id={document.id} onChanged={onChanged} onClose={() => setDetails(false)} />}
  {open && <DocumentReader document={document} profile={profile} preview={Boolean(backend.localFiles)} onClose={() => setOpen(false)} detail={<DocumentHistory backend={backend} profile={profile} id={document.id} onChanged={onChanged} onClose={() => setOpen(false)} />} />}
 </>;
}
export function RequestEvidence({ backend, profile, request }: { backend: Backend; profile: Profile; request: string }) {
 const list = useRpc<DocumentRow[]>(backend, 'request_evidence', { p_request: request });
 return <section><h3>Supporting documents</h3><LoadState {...list} />{list.data?.map(doc => <DocumentAccess key={doc.id} backend={backend} profile={profile} document={doc} />)}{!list.loading && !list.error && !list.data?.length && <p>No document is linked to this request.</p>}</section>;
}
export default function ContextDocuments({ backend, profile, project }: { backend: Backend; profile: Profile; project: string }) {
 const [offset, setOffset] = useState(0);
 const list = useRpc<{ items: DocumentRow[]; has_more: boolean }>(backend, 'document_library', { p_project: project, p_offset: offset });
 return <section className="calm-panel"><h2>Project documents</h2><LoadState {...list} />
  {list.data?.items.map(doc => <article className="context-document" key={doc.id}><strong>{doc.title}</strong><p>{doc.doc_no} · Revision {doc.revision} · {doc.status.replaceAll('_', ' ')}</p><DocumentAccess backend={backend} profile={profile} document={doc} onChanged={list.reload} /></article>)}
  {!list.loading && !list.error && !list.data?.items.length && <p>No documents are available to you in this project.</p>}
  <div className="actions"><button disabled={!offset} onClick={() => setOffset(value => value - 50)}>Previous documents</button><button disabled={!list.data?.has_more} onClick={() => setOffset(value => value + 50)}>Next documents</button></div>
 </section>;
}
