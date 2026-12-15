import { useState } from 'react';
import { downloadFile, type Backend, type Profile } from './data';
import { LoadState, useRpc } from './workflow-ui';
import { LocalFileStore, downloadLocal } from './local-files';
import { EmptyState } from './design/EmptyState';
import { Chip, DIVISION_TONE, FigureRow } from './design/PageParts';
import { formatViewerDate, useCountryContext } from './CountryContext';
import DocumentReader from './DocumentReader';
interface Report {
  id: string; project: string; captured_at: string; note: string;
  photos: { id: string; name: string; size: number; sha256: string }[];
}
const WEEK = 7 * 86400000;

/** The four figures at the top of Field reports: what came in from site, and what is still on this device. */
export function FieldFigures({ backend, queueCount }: { backend: Backend; queueCount: number }) {
  const list = useRpc<{ items: Report[]; has_more: boolean }>(backend, 'field_report_page', { p_offset: 0 });
  const recent = (list.data?.items || []).filter(r => Date.now() - new Date(r.captured_at).getTime() < WEEK);
  return <FigureRow items={[
    { label: 'Reports this week', value: list.error ? '—' : recent.length },
    { label: 'Photos this week', value: list.error ? '—' : recent.reduce((n, r) => n + r.photos.length, 0) },
    { label: 'Projects reporting', value: list.error ? '—' : new Set(recent.map(r => r.project)).size },
    { label: 'Saved on this device', value: queueCount, alert: queueCount > 0 },
  ]} />;
}

export default function FieldReportHistory({ backend, profile, sampleMode, divisionOf = () => undefined }: {
  backend: Backend; profile: Profile; sampleMode: boolean; divisionOf?: (project: string) => string | undefined;
}) {
  const { timeZone } = useCountryContext();
  const [offset, setOffset] = useState(0), [error, setError] = useState('');
  const [photoPreview, setPhotoPreview] = useState<{ id: string; name: string; project: string; report: string } | null>(null);
  const list = useRpc<{ items: Report[]; has_more: boolean }>(backend, 'field_report_page', { p_offset: offset });
  return <section className="calm-panel field-history" aria-label="Synced field reports">
    {photoPreview && <DocumentReader kind="field" document={{ id: photoPreview.id, title: photoPreview.name, project: photoPreview.project, doc_no: photoPreview.report, revision: 0, status: 'attached', division: 'COR' }} profile={profile} preview={sampleMode} onClose={() => setPhotoPreview(null)} />}
    <header className="calm-panel-head"><h2>From site</h2><button type="button" className="calm-link" onClick={list.reload}>Refresh synced reports</button></header>
    <LoadState {...list} />
    {error && <p role="alert" className="error">{error}</p>}
    {!list.loading && !list.error && !list.data?.items.length && <EmptyState title="No synced field reports" body="Reports appear here after Sync now confirms their delivery." action={{ label: 'Review site note', onClick: () => { const field = document.querySelector<HTMLTextAreaElement>('textarea[name="note"]'); field?.scrollIntoView({ block: 'center' }); field?.focus(); } }} />}
    {!!list.data?.items.length && <ul className="calm-list field-list">{list.data.items.map(report => <li key={report.id}><article className="field-item">
      <span>
        <strong>{(report.note || 'Site note').split(/\r?\n/)[0].slice(0, 120)}</strong>
        <small>{formatViewerDate(report.captured_at, timeZone)}{report.photos.length ? ` · ${report.photos.length} photo${report.photos.length === 1 ? '' : 's'}` : ''}</small>
        {report.note && report.note.length > 120 && <small className="field-note">{report.note}</small>}
        {report.photos.length > 0 && <span className="actions">{report.photos.map(photo => <span key={photo.id}><button type="button" onClick={() => setPhotoPreview({ ...photo, project: report.project, report: report.id })}>Preview {photo.name}</button><button onClick={async () => {
          setError('');
          try {
            if (sampleMode) {
              const saved = await new LocalFileStore(profile.id).get(photo.id);
              if (!saved) throw Error('This sample photo is not saved in this browser profile.');
              downloadLocal(saved);
            } else await downloadFile(photo.id, 'field', photo.name);
          } catch (e) { setError((e as Error).message); }
        }}>Download {photo.name}</button></span>)}</span>}
      </span>
      <Chip tone={DIVISION_TONE[divisionOf(report.project) || ''] || 'neutral'}>{report.project}</Chip>
    </article></li>)}</ul>}
    {(offset > 0 || list.data?.has_more) && <div className="actions"><button disabled={list.loading || !offset} onClick={() => setOffset(n => n - 50)}>Newer reports</button>
      <button disabled={list.loading || !list.data?.has_more} onClick={() => setOffset(n => n + 50)}>Older reports</button></div>}
  </section>;
}
