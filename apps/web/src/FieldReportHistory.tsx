import { useState } from 'react';
import { downloadFile, type Backend, type Profile } from './data';
import { LoadState, useRpc } from './workflow-ui';
import { LocalFileStore, downloadLocal } from './local-files';
interface Report {
  id: string; project: string; captured_at: string; note: string;
  photos: { id: string; name: string; size: number; sha256: string }[];
}
export default function FieldReportHistory({ backend, profile, preview }: { backend: Backend; profile: Profile; preview: boolean }) {
  const [offset, setOffset] = useState(0), [error, setError] = useState('');
  const list = useRpc<{ items: Report[]; has_more: boolean }>(backend, 'field_report_page', { p_offset: offset });
  return <section className="workflow-stack" aria-label="Synced field reports">
    <h2>Synced field reports</h2><LoadState {...list} />
    {error && <p role="alert" className="error">{error}</p>}
    <button onClick={list.reload}>Refresh synced reports</button>
    {!list.loading && !list.error && !list.data?.items.length && <p>No synced reports in this view. Saved reports appear here after Sync now confirms delivery.</p>}
    {list.data?.items.map(report => <article key={report.id} className="form-panel">
      <h3>{report.project} · {new Date(report.captured_at).toLocaleString('en-GB')}</h3>
      <p>{report.note}</p><div className="actions">{report.photos.map(photo => <button key={photo.id} onClick={async () => {
        setError('');
        try {
          if (preview) {
            const saved = await new LocalFileStore(profile.id).get(photo.id);
            if (!saved) throw Error('This sample photo is not saved in this browser profile.');
            downloadLocal(saved);
          } else await downloadFile(photo.id, 'field', photo.name);
        } catch (e) { setError((e as Error).message); }
      }}>Download {photo.name}</button>)}</div>
    </article>)}
    <div className="actions"><button disabled={list.loading || !offset} onClick={() => setOffset(n => n - 50)}>Newer reports</button>
      <button disabled={list.loading || !list.data?.has_more} onClick={() => setOffset(n => n + 50)}>Older reports</button></div>
  </section>;
}
