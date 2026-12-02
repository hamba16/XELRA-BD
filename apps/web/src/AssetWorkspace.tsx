import { useMemo, useState } from 'react';
import type { Backend, Snapshot } from './data';
import { LoadState, RpcForm, useRpc, type Row } from './workflow-ui';
import { PageHero } from './design/PageHero';

/* Asset Management module (Master Plan: a standalone module inside the Central Director profile;
   first cut = portfolio list plus field/condition survey). It is built on the existing "portfolio"
   register, so every read and write goes through register_page / create_record / update_record and
   the registers.manage permission in the database. Nothing here widens access. */

type Condition = 'good' | 'fair' | 'poor' | 'critical';
interface Survey { date: string; condition: Condition; note: string; by: string }
interface AssetData {
  description?: string; asset_class?: string; location?: string; condition?: Condition; value_ugx?: number;
  last_survey?: string; next_survey?: string; project?: string; owner_client?: string; surveys?: Survey[];
}
interface Asset extends Row { id: string; title: string; division: string; status: string; version: number; owner_id?: string; data: AssetData }

const CONDITIONS: Condition[] = ['good', 'fair', 'poor', 'critical'];
const CLASSES = ['Building', 'Land', 'Road', 'Bridge', 'Water and drainage', 'Plant and equipment', 'Other'];
const label = (c?: string) => c ? c[0].toUpperCase() + c.slice(1) : 'Not surveyed';
const ugx = (n?: number) => typeof n === 'number' && Number.isFinite(n) ? `UGX ${n >= 1e9 ? `${(n / 1e9).toFixed(2)}bn` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}m` : n.toLocaleString('en-GB')}` : '—';
const date = (iso?: string) => iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const daysUntil = (iso?: string) => iso ? Math.round((new Date(`${iso}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000) : null;

export default function AssetWorkspace({ backend, data, onOpenDocuments, onRefresh }: { backend: Backend; data: Snapshot; onOpenDocuments: () => void; onRefresh?: () => void }) {
  const profile = data.profile;
  const manages = profile.permissions.includes('registers.manage');
  const [search, setSearch] = useState(''), [selected, setSelected] = useState(''), [adding, setAdding] = useState(false), [condition, setCondition] = useState<'all' | Condition>('all');
  const list = useRpc<Asset[]>(backend, 'register_page', { p_module: 'portfolio', p_search: search, p_offset: 0 });
  const assets = useMemo(() => (list.data || []).filter(a => a.status !== 'inactive'), [list.data]);
  const shown = assets.filter(a => condition === 'all' || a.data?.condition === condition);
  const current = assets.find(a => a.id === selected);
  const value = assets.reduce((sum, a) => sum + (Number(a.data?.value_ugx) || 0), 0);
  const counts = Object.fromEntries(CONDITIONS.map(c => [c, assets.filter(a => a.data?.condition === c).length])) as Record<Condition, number>;
  const surveyed = CONDITIONS.reduce((n, c) => n + counts[c], 0);
  const due = assets.filter(a => { const d = daysUntil(a.data?.next_survey); return d !== null && d <= 30; })
    .sort((a, b) => String(a.data.next_survey).localeCompare(String(b.data.next_survey)));
  const amgProjects = data.projects.filter(p => p.division === 'AMG');
  const amgDocs = data.documents.filter(d => d.division === 'AMG');

  return <div className="amg-module">
    <PageHero tone="asset" className="amg-hero" eyebrow="Asset Management · Portfolio"
      title={assets.length ? `${assets.length} asset${assets.length === 1 ? '' : 's'} under management` : 'Portfolio register'}
      subtitle="Condition, value and survey schedule for every asset Dreniak manages."
      onRefresh={() => { list.reload(); onRefresh?.(); }} refreshing={list.loading}
      stats={[
        { label: 'Portfolio value', value: ugx(value) },
        { label: 'In good condition', value: surveyed ? `${Math.round(counts.good / surveyed * 100)}%` : '—' },
        { label: 'Surveys due in 30 days', value: due.length },
        { label: 'Active assignments', value: amgProjects.length },
      ]} />

    {!manages && <div className="notice">The portfolio register is managed from the Central Director profile. Ask the Central Director or IT Administrator for portfolio access; your Asset Management projects and documents are below.</div>}

    {manages && <>
      <section className="amg-condition x-glass" aria-label="Condition across the portfolio">
        <div className="amg-section-head"><h3>Condition across the portfolio</h3><span className="muted">{surveyed} of {assets.length} surveyed</span></div>
        <div className="amg-condition-bar" role="img" aria-label={CONDITIONS.map(c => `${counts[c]} ${c}`).join(', ')}>
          {CONDITIONS.map(c => counts[c] > 0 && <span key={c} className={`is-${c}`} style={{ flexGrow: counts[c] }} />)}
          {!surveyed && <span className="is-empty" style={{ flexGrow: 1 }} />}
        </div>
        <div className="amg-condition-legend" role="group" aria-label="Filter by condition">
          <button type="button" aria-pressed={condition === 'all'} onClick={() => setCondition('all')}>All <strong>{assets.length}</strong></button>
          {CONDITIONS.map(c => <button type="button" key={c} aria-pressed={condition === c} onClick={() => setCondition(c)}><i className={`dot is-${c}`} aria-hidden="true" />{label(c)} <strong>{counts[c]}</strong></button>)}
        </div>
      </section>

      <div className="amg-grid">
        <section className="amg-portfolio" aria-label="Portfolio register">
          <div className="amg-toolbar">
            <label className="amg-search">Search portfolio<input type="search" value={search} maxLength={200} onChange={e => setSearch(e.target.value)} placeholder="Asset name" /></label>
            <button type="button" className="primary" aria-expanded={adding} onClick={() => setAdding(v => !v)}>{adding ? 'Close new asset' : 'Add asset'}</button>
          </div>
          {adding && <RpcForm backend={backend} profile={profile} name="create_record" title="Add an asset to the portfolio" submit="Add asset" fields={[
            { name: 'p_title', label: 'Asset name', required: true },
            { name: 'asset_class', label: 'Asset class', options: CLASSES.map(c => ({ value: c, label: c })), required: true },
            { name: 'location', label: 'Location', required: true },
            { name: 'value_ugx', label: 'Current value · UGX', type: 'number', min: 0, step: '1' },
            { name: 'condition', label: 'Condition at intake', options: CONDITIONS.map(c => ({ value: c, label: label(c) })), required: true },
            { name: 'next_survey', label: 'Next condition survey', type: 'date' },
            { name: 'project', label: 'Linked project (optional)' },
            { name: 'owner_client', label: 'Client or owner (optional)' },
          ]} build={v => ({
            p_module: 'portfolio', p_division: 'AMG', p_title: v.p_title, p_expires: null,
            p_data: { asset_class: v.asset_class, location: v.location, value_ugx: v.value_ugx ? Number(v.value_ugx) : null, condition: v.condition,
              last_survey: new Date().toISOString().slice(0, 10), next_survey: v.next_survey || null, project: v.project || null, owner_client: v.owner_client || null,
              surveys: [{ date: new Date().toISOString().slice(0, 10), condition: v.condition, note: 'Condition recorded at intake.', by: profile.name }] },
          })} onSaved={() => { setAdding(false); list.reload(); }} />}
          <LoadState {...list} />
          <div className="amg-cards">
            {shown.map(a => {
              const next = daysUntil(a.data?.next_survey);
              return <button type="button" key={a.id} className={`amg-card x-glass${selected === a.id ? ' is-selected' : ''}`} aria-pressed={selected === a.id} onClick={() => setSelected(a.id === selected ? '' : a.id)}>
                <span className="amg-card-top"><span className="amg-class">{a.data?.asset_class || 'Asset'}</span><span className={`status ${a.data?.condition || 'closed'}`}>{label(a.data?.condition)}</span></span>
                <strong className="amg-card-title">{a.title}</strong>
                <span className="amg-card-meta">{a.data?.location || 'Location not recorded'}{a.data?.project ? ` · ${a.data.project}` : ''}</span>
                <span className="amg-card-foot"><span>{ugx(a.data?.value_ugx)}</span>
                  <span className={next !== null && next < 0 ? 'is-overdue' : next !== null && next <= 30 ? 'is-soon' : ''}>{next === null ? 'No survey booked' : next < 0 ? `Survey ${-next}d overdue` : next === 0 ? 'Survey today' : `Survey in ${next}d`}</span></span>
              </button>;
            })}
          </div>
          {!list.loading && !list.error && !shown.length && <div className="empty x-glass"><h3>{assets.length ? 'No assets in this condition.' : 'No assets in the portfolio yet.'}</h3><p>{assets.length ? 'Choose another condition above.' : 'Use Add asset to register the first one.'}</p></div>}
        </section>

        <aside className="amg-side">
          {current ? <AssetDetail key={`${current.id}:${current.version}`} backend={backend} profile={profile} asset={current} onClose={() => setSelected('')} onSaved={list.reload} />
            : <section className="x-glass amg-panel" aria-label="Survey schedule">
              <h3>Survey schedule</h3>
              {due.length ? <ol className="amg-due">{due.map(a => { const d = daysUntil(a.data.next_survey)!; return <li key={a.id}>
                <button type="button" onClick={() => setSelected(a.id)}><strong>{a.title}</strong><small>{date(a.data.next_survey)} · {a.data.location}</small></button>
                <span className={`status ${d < 0 ? 'overdue' : 'due'}`}>{d < 0 ? `${-d}d overdue` : d === 0 ? 'Today' : `${d}d`}</span></li>; })}</ol>
                : <p className="muted">No condition surveys due in the next 30 days.</p>}
            </section>}
          <section className="x-glass amg-panel" aria-label="Asset Management work">
            <h3>Assignments and reports</h3>
            <ul className="amg-links">
              {amgProjects.map(p => <li key={p.code}><span className="code">{p.code}</span> {p.title}<span className="amg-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, p.progress))} aria-label={`${p.code} progress`}><i style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }} /></span></li>)}
              {!amgProjects.length && <li className="muted">No Asset Management projects in view.</li>}
            </ul>
            <button type="button" onClick={onOpenDocuments}>Open Asset Management documents{amgDocs.length ? ` · ${amgDocs.length}` : ''}</button>
          </section>
        </aside>
      </div>
    </>}

    {!manages && <section className="x-glass amg-panel" aria-label="Asset Management work">
      <h3>Assignments and reports</h3>
      <ul className="amg-links">{amgProjects.map(p => <li key={p.code}><span className="code">{p.code}</span> {p.title}</li>)}{!amgProjects.length && <li className="muted">No Asset Management projects in view.</li>}</ul>
      <button type="button" onClick={onOpenDocuments}>Open documents</button>
    </section>}
  </div>;
}

function AssetDetail({ backend, profile, asset, onClose, onSaved }: { backend: Backend; profile: Snapshot['profile']; asset: Asset; onClose: () => void; onSaved: () => void }) {
  const surveys = [...(asset.data?.surveys || [])].sort((a, b) => b.date.localeCompare(a.date));
  return <section className="x-glass amg-panel amg-detail" aria-label="Asset details">
    <div className="amg-section-head"><div><p className="eyebrow">{asset.data?.asset_class || 'Asset'}</p><h3>{asset.title}</h3></div><button type="button" onClick={onClose}>Close</button></div>
    <dl className="amg-facts">
      <div><dt>Location</dt><dd>{asset.data?.location || '—'}</dd></div>
      <div><dt>Condition</dt><dd><span className={`status ${asset.data?.condition || 'closed'}`}>{label(asset.data?.condition)}</span></dd></div>
      <div><dt>Value</dt><dd>{ugx(asset.data?.value_ugx)}</dd></div>
      <div><dt>Last survey</dt><dd>{date(asset.data?.last_survey)}</dd></div>
      <div><dt>Next survey</dt><dd>{date(asset.data?.next_survey)}</dd></div>
      <div><dt>Client or owner</dt><dd>{asset.data?.owner_client || '—'}</dd></div>
    </dl>
    <RpcForm backend={backend} profile={profile} name="update_record" title="Log a condition survey" submit="Save survey" initialKey={`${asset.id}:${asset.version}`} fields={[
      { name: 'survey_date', label: 'Survey date', type: 'date', required: true, value: new Date().toISOString().slice(0, 10) },
      { name: 'condition', label: 'Condition found', options: CONDITIONS.map(c => ({ value: c, label: label(c) })), required: true, value: asset.data?.condition || 'good' },
      { name: 'value_ugx', label: 'Revised value · UGX (optional)', type: 'number', min: 0, step: '1' },
      { name: 'next_survey', label: 'Next survey', type: 'date', value: asset.data?.next_survey || '' },
      { name: 'note', label: 'Findings', type: 'textarea', required: true },
    ]} build={v => ({
      p_id: asset.id, p_version: asset.version, p_title: asset.title, p_status: asset.status, p_expires: null, p_owner: asset.owner_id || null,
      p_data: { ...asset.data, condition: v.condition, last_survey: v.survey_date, next_survey: v.next_survey || null,
        value_ugx: v.value_ugx ? Number(v.value_ugx) : asset.data?.value_ugx ?? null,
        surveys: [...(asset.data?.surveys || []), { date: v.survey_date, condition: v.condition, note: v.note.slice(0, 300), by: profile.name }].slice(-30) },
    })} onSaved={onSaved} />
    <h4>Survey history</h4>
    {surveys.length ? <ol className="amg-surveys">{surveys.map((s, i) => <li key={`${s.date}-${i}`}>
      <span className={`status ${s.condition}`}>{label(s.condition)}</span><div><strong>{date(s.date)}</strong> · {s.by}<p>{s.note}</p></div></li>)}</ol>
      : <p className="muted">No surveys recorded yet.</p>}
  </section>;
}
