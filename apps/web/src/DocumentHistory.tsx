import { useState } from 'react';
import type { Backend, DocumentRow, Profile } from "./data";
import { Action, LoadState, Records, RpcForm, Timeline, text, useRpc, type Row } from "./workflow-ui";
import DocumentUpload from './DocumentUpload';
export default function DocumentHistory({ backend, profile, id, onChanged, onClose, onRead }: { backend: Backend; profile: Profile; id: string; onChanged: () => void; onClose: () => void; onRead?: (document: DocumentRow) => void }) {
  const detail = useRpc<{ document: Row; timeline: Row[] }>(backend, "document_detail", { p_id: id });
  const refresh = () => { detail.reload(); onChanged(); };
  const [offset, setOffset] = useState(0), [commentId, setCommentId] = useState(() => crypto.randomUUID());
  const comments = useRpc<Row[]>(backend, 'document_comments', { p_id: id, p_offset: offset });
  const external = !['staff', 'it_admin'].includes(profile.principal), readOnly = Boolean(profile.impersonation?.active);
  return <aside className="form-panel workflow-stack" aria-label="Document details">
    <button onClick={onClose}>Close document details</button><LoadState {...detail} />
    {detail.data && <><h3>{text(detail.data.document.doc_no)}</h3><p>{text(detail.data.document.title)}</p><p>{text(detail.data.document.excerpt)}</p>
      {!!detail.data.document.has_file && onRead && <button type="button" onClick={() => onRead(detail.data!.document as unknown as DocumentRow)}>Read document</button>}
      {!readOnly && !backend.localFiles && detail.data.document.status === 'draft' && !!detail.data.document.can_manage && <DocumentUpload profile={profile} document={detail.data.document as unknown as DocumentRow} onSaved={refresh} />}
      <p className="notice">{detail.data.document.external_shared ? 'Shared with authorised external project participants.' : 'Internal document. Release does not share it externally.'}</p>
      {!readOnly && !!detail.data.document.can_release && detail.data.document.status === 'released' && !!detail.data.document.project && <Action backend={backend} name="set_document_audience" args={{ p_id: id, p_shared: !detail.data.document.external_shared, p_version: detail.data.document.audience_version || 1 }} onDone={refresh}>{detail.data.document.external_shared ? 'Stop external sharing' : 'Share this revision with project participants'}</Action>}
      {!!detail.data.document.verified_at && <p>Verified file: {text(detail.data.document.file_name)} · {text(detail.data.document.file_size)} bytes</p>}
      {!!detail.data.document.sha256 && <details><summary>File checksum</summary><p className="code">{text(detail.data.document.sha256)}</p></details>}
      {!readOnly && detail.data.document.status === "in_review" && !!detail.data.document.can_release && <RpcForm backend={backend} profile={profile} name="return_document" title="Request changes" initialKey={id} fields={[{ name: "p_reason", label: "Changes needed", type: "textarea", required: true }]} build={v => ({ p_id: id, ...v })} onSaved={refresh} submit="Return for changes" />}
      {!readOnly && detail.data.document.status === "released" && <RpcForm backend={backend} profile={profile} name="acknowledge_document" title="Acknowledge this revision" initialKey={id} fields={[{ name: "p_name", label: "Your typed name", required: true }]} build={v => ({ p_id: id, ...v })} onSaved={refresh} submit="Record acknowledgement"><p className="muted">Records your name and the acknowledgement time against this revision.</p></RpcForm>}
      <Timeline events={detail.data.timeline} />
      <h3>Revision comments</h3><LoadState {...comments} />
      <Records rows={comments.data || []} state={comments} columns={[["author", "From"], ["body", "Comment"], ["page_number", "Page"], ["audience", "Audience"]]} />
      <div className="actions"><button disabled={!offset} onClick={() => setOffset(value => value - 50)}>Newer comments</button><button disabled={(comments.data?.length || 0) < 50} onClick={() => setOffset(value => value + 50)}>Older comments</button></div>
      {!readOnly && profile.principal !== 'auditor' && ['draft', 'in_review', 'released'].includes(String(detail.data.document.status)) && <RpcForm backend={backend} profile={profile} name="add_document_comment" initialKey={id} title="Comment on this revision" submit="Post comment" fields={[
        { name: 'p_body', label: 'Comment', type: 'textarea', required: true }, { name: 'p_page', label: 'Page (optional)', type: 'number', min: 1, max: 100000 },
        { name: 'p_audience', label: 'Comment audience', required: true, options: [...(!external ? [{ value: 'internal', label: 'Internal staff' }] : []), ...(detail.data.document.external_shared ? [{ value: 'shared', label: 'All authorised readers of this revision' }] : [])] },
      ]} build={values => ({ p_id: id, p_comment: commentId, p_body: values.p_body, p_page: values.p_page ? Number(values.p_page) : null, p_audience: values.p_audience })} onSaved={() => { setCommentId(crypto.randomUUID()); setOffset(0); comments.reload(); }} />}
    </>}
  </aside>;
}
