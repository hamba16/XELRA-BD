import { useEffect, useState } from 'react';
import { liveFileDelivery, type DocumentRow, type Profile } from './data';
import { LocalFileStore, type StoredFile } from './local-files';
import type { UploadContext } from './file-delivery';

interface Pending { id: string; expected: string | null }
export default function DocumentUpload({ profile, document, onSaved, deliver }: {
  profile: Profile; document: DocumentRow; onSaved: () => void;
  deliver?: (file: StoredFile, context: UploadContext) => Promise<unknown>;
}) {
  const key = `xelra-document-upload:${profile.id}:${document.id}`;
  const [pending, setPending] = useState<Pending | null>(null), [file, setFile] = useState<StoredFile | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [status, setStatus] = useState('');
  useEffect(() => {
    let current = true;
    void (async () => {
      try {
        const value = JSON.parse(localStorage.getItem(key) || 'null') as Pending | null;
        if (!value) return;
        const saved = await new LocalFileStore(profile.id).get(value.id);
        if (!saved) { localStorage.removeItem(key); throw Error('The saved upload is no longer on this device. Choose the original file again.'); }
        if (current) { setPending(value); setFile(saved); setStatus('Saved on this device. Ready to retry.'); }
      } catch (e) { if (current) setError((e as Error).message); }
    })();
    return () => { current = false; };
  }, [key, profile.id]);
  return <div className="workflow-stack">
    <label>File for {document.doc_no}<input type="file" disabled={busy || !!file} accept=".pdf,.docx,.xlsx,.pptx,.dwg,.dxf,.jpg,.jpeg,.png,.webp,.csv,.zip" onChange={async event => {
      const selected = event.target.files?.[0]; if (!selected) return;
      setBusy(true); setError(''); setStatus('Saving file on this device…');
      try {
        const draft = { id: crypto.randomUUID(), expected: document.upload_id || null };
        const saved = await new LocalFileStore(profile.id).put(draft.id, selected);
        try { localStorage.setItem(key, JSON.stringify(draft)); }
        catch { await new LocalFileStore(profile.id).remove(draft.id); throw Error('The upload could not be saved for retry. Keep the original file.'); }
        setPending(draft); setFile(saved); setStatus('Saved on this device. Ready to upload.');
      } catch (e) { setError((e as Error).message); setStatus(''); } finally { setBusy(false); }
    }} /></label>
    <small>Up to 20 MB. Replacing a draft file does not change earlier revisions.</small>
    {file && pending && <><span>{file.name}</span><div className="actions">
      <button disabled={busy} onClick={async () => {
        setBusy(true); setError(''); setStatus('Uploading and verifying private file…');
        try {
          await (deliver || liveFileDelivery(profile.id).upload)(file, { purpose: 'document', record: document.id, expected: pending.expected });
          await new LocalFileStore(profile.id).remove(pending.id);
          localStorage.removeItem(key);
          setFile(null); setPending(null); setStatus('File verified and attached.'); onSaved();
        } catch (e) { setError((e as Error).message); setStatus('Saved on this device. Retry when ready.'); }
        finally { setBusy(false); }
      }}>{busy ? 'Uploading…' : 'Upload saved file'}</button>
      <button disabled={busy} onClick={async () => {
        try { await new LocalFileStore(profile.id).remove(pending.id); localStorage.removeItem(key); setPending(null); setFile(null); setStatus('Saved upload discarded. The attached document is unchanged.'); setError(''); }
        catch (e) { setError((e as Error).message); }
      }}>Discard saved upload</button>
    </div></>}
    {status && <span role="status">{status}</span>}{error && <span role="alert" className="error">{error}</span>}
  </div>;
}
