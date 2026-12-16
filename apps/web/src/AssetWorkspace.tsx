import { useEffect, useMemo, useState } from 'react';
import { CountUp } from './design/Animate';
import type { Backend, Snapshot } from './data';
import { LoadState, RpcForm, useRpc, type Row } from './workflow-ui';
import { formatViewerDate, useCountryContext } from './CountryContext';
import { RefreshButton } from './design/PageHero';
import { ApprovalCard, type Approval } from '../../../packages/lab/src/ui/ApprovalCard';

/* Asset Management module (Master Plan: a standalone module inside the Central Director profile, who is also
   its head; the teams do portfolio analysis and field survey). Navy band with the arcs from the right half of the
   Dreniak mark, then the portfolio register, survey schedule, approvals, value by asset type, assignments and
   documents. The register is built on the existing "portfolio" register, so every read and write goes through
   register_page / create_record / update_record and the registers.manage permission. Nothing here widens access. */

type Condition = 'good' | 'fair' | 'poor' | 'critical';
interface Survey { date: string; condition: Condition; note: string; by: string }
interface AssetData {
  description?: string; asset_class?: string; location?: string; condition?: Condition; value_ugx?: number;
  last_survey?: string; next_survey?: string; project?: string; owner_client?: string; surveys?: Survey[];
}
interface Asset extends Row { id: string; title: string; division: string; status: string; version: number; owner_id?: string; data: AssetData }
type Milestone = { id: string; title: string; due_on: string | null; completed_at: string | null };
type FieldReport = { id: string; project: string; captured_at: string; note: string | null };

const CONDITIONS: Condition[] = ['good', 'fair', 'poor', 'critical'];
const CLASSES = ['Building', 'Land', 'Road', 'Bridge', 'Water and drainage', 'Plant and equipment', 'Other'];
const label = (c?: string) => c ? c[0].toUpperCase() + c.slice(1) : 'Not surveyed';
const ugx = (n?: number) => typeof n === 'number' && Number.isFinite(n) ? `UGX ${n >= 1e9 ? `${(n / 1e9).toFixed(2)}bn` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}m` : n.toLocaleString('en-GB')}` : '—';
const short = (n: number) => ugx(n).replace(/^UGX /, '');
const date = (iso?: string) => iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const dayMonth = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const daysUntil = (iso?: string) => iso ? Math.round((new Date(`${iso}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000) : null;
const surveyText = (d: number | null) => d === null ? 'No survey booked' : d < 0 ? `${-d}d overdue` : d === 0 ? 'Survey today' : `Survey in ${d}d`;

export default function AssetWorkspace({ backend, data, onOpenDocuments, onOpenProjects, onOpenRequests, onDecide, onRefresh }: {
  backend: Backend; data: Snapshot; onOpenDocuments: () => void; onOpenProjects: () => void; onOpenRequests: () => void;
  onDecide: (id: string, approve: boolean, comment?: string) => Promise<void>; onRefresh?: () => void;
}) {
  const { timeZone } = useCountryContext();
  const profile = data.profile;
  const manages = profile.permissions.includes('registers.manage');
  const [search, setSearch] = useState(''), [selected, setSelected] = useState(''), [adding, setAdding] = useState(false), [condition, setCondition] = useState<'all' | Condition>('all');
  const list = useRpc<Asset[]>(backend, 'register_page', { p_module: 'portfolio', p_search: search, p_offset: 0 });
  const assets = useMemo(() => (list.data || []).filter(a => a.status !== 'inactive'), [list.data]);
  const shown = assets.filter(a => condition === 'all' || a.data?.condition === condition);
  const current = assets.find(a => a.id === selected);
  const value = assets.reduce((sum, a) => sum + (Number(a.data?.value_ugx) || 0), 0);
  const atRisk = assets.filter(a => a.data?.condition === 'poor' || a.data?.condition === 'critical').reduce((sum, a) => sum + (Number(a.data?.value_ugx) || 0), 0);
  const counts = Object.fromEntries(CONDITIONS.map(c => [c, assets.filter(a => a.data?.condition === c).length])) as Record<Condition, number>;
  const surveyed = CONDITIONS.reduce((n, c) => n + counts[c], 0);
  const due = assets.filter(a => { const d = daysUntil(a.data?.next_survey); return d !== null && d <= 30; })
    .sort((a, b) => String(a.data.next_survey).localeCompare(String(b.data.next_survey)));
  const byType = Object.entries(assets.reduce<Record<string, number>>((all, a) => {
    const key = a.data?.asset_class || 'Other';
    return { ...all, [key]: (all[key] || 0) + (Number(a.data?.value_ugx) || 0) };
  }, {})).sort((a, b) => b[1] - a[1]);

  const amgProjects = data.projects.filter(p => p.division === 'AMG');
  const amgDocs = data.documents.filter(d => d.division === 'AMG');
  const working = amgDocs.filter(d => d.status === 'in_review' || d.status === 'draft')
    .sort((a, b) => (a.status === b.status ? String(b.created_at || '').localeCompare(String(a.created_at || '')) : a.status === 'in_review' ? -1 : 1));
  const decisions = data.requests.filter(r => r.division === 'AMG' && r.status === 'pending' && r.can_decide);
  const waitingElsewhere = data.requests.filter(r => r.division === 'AMG' && r.status === 'pending' && !r.can_decide).length;

  // Next milestone per assignment, and the latest field survey note from site.
  const [milestones, setMilestones] = useState<Record<string, Milestone[]>>({});
  const codeList = amgProjects.map(p => p.code).join(',');
  useEffect(() => {
    let live = true;
    void Promise.all(codeList.split(',').filter(Boolean).map(code =>
      backend.rpc('project_detail', { p_code: code })
        .then(r => [code, ((r as { milestones?: Milestone[] }).milestones || [])] as const)
        .catch(() => [code, []] as const),
    )).then(rows => { if (live) setMilestones(Object.fromEntries(rows)); });
    return () => { live = false; };
  }, [backend, codeList]);
  const reports = useRpc<{ items: FieldReport[] }>(backend, 'field_report_page', { p_offset: 0 });
  const latestNote = (code: string) => (reports.data?.items || []).find(r => r.project === code);
  const nextMilestone = (code: string) => (milestones[code] || []).filter(m => !m.completed_at && m.due_on)
    .sort((a, b) => String(a.due_on).localeCompare(String(b.due_on)))[0];

  const refresh = () => { list.reload(); reports.reload(); onRefresh?.(); };

  return <div className="amg-v2">
    <section className="amg-band x-glass" aria-labelledby="amg-title">
      <div className="amg-band-head">
        <svg className="amg-band-mark" viewBox="0 0 26 22" aria-hidden="true"><path d="M2 20 A 4 4 0 0 1 6 16" /><path d="M2 20 A 10 10 0 0 1 12 10" /><path d="M2 20 A 16 16 0 0 1 18 4" /></svg>
        <h1 id="amg-title" className="amg-band-name">Asset Management</h1>
        <RefreshButton onClick={refresh} busy={list.loading} />
      </div>
      <dl className="amg-band-stats">
        <div><dt>Portfolio value</dt><dd>{manages ? <CountUp value={ugx(value)} /> : '—'}</dd></div>
        <div><dt>Value at risk</dt><dd>{manages ? <CountUp value={ugx(atRisk)} /> : '—'}</dd></div>
        <div><dt>Surveys due in 30 days</dt><dd>{manages ? <CountUp value={due.length} /> : '—'}</dd></div>
        <div className={decisions.length ? 'is-key' : undefined}><dt>Approvals waiting</dt><dd><CountUp value={decisions.length} /></dd></div>
      </dl>
    </section>

    {!manages && <div className="notice">The portfolio register is managed from the Central Director profile. Ask the Central Director or IT Administrator for portfolio access; your Asset Management assignments and documents are below.</div>}

    <div className="amg-v2-row">
      {manages && <section className="amg-card-panel x-glass amg-portfolio" aria-label="Portfolio register">
        <header><h2>Portfolio</h2><span className="muted">{surveyed} of {assets.length} surveyed</span></header>
        <div className="amg-condition-bar" role="img" aria-label={CONDITIONS.map(c => `${counts[c]} ${c}`).join(', ')}>
          {CONDITIONS.map(c => counts[c] > 0 && <span key={c} className={`is-${c}`} style={{ flexGrow: counts[c] }} />)}
          {!surveyed && <span className="is-empty" style={{ flexGrow: 1 }} />}
        </div>
        <div className="amg-tools">
          <div className="amg-filter" role="group" aria-label="Filter by condition">
            <button type="button" aria-pressed={condition === 'all'} onClick={() => setCondition('all')}>All</button>
            {CONDITIONS.map(c => <button type="button" key={c} aria-pressed={condition === c} onClick={() => setCondition(c)}>{label(c)}</button>)}
          </div>
          <label className="amg-search">Search<input type="search" value={search} maxLength={200} onChange={e => setSearch(e.target.value)} placeholder="Asset name" /></label>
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
        {shown.length > 0 && <div className="amg-table">
          <div className="amg-row is-head" aria-hidden="true"><span>Asset</span><span>Type</span><span>Condition</span><span>Value</span><span>Next survey</span></div>
          {shown.map(a => {
            const next = daysUntil(a.data?.next_survey);
            return <button type="button" key={a.id} className={`amg-row amg-card${selected === a.id ? ' is-selected' : ''}`} aria-pressed={selected === a.id} onClick={() => setSelected(a.id === selected ? '' : a.id)}>
              <span className="amg-row-name"><strong>{a.title}</strong><small>{a.data?.location || 'Location not recorded'}{a.data?.project ? ` · ${a.data.project}` : ''}</small></span>
              <span className="amg-row-type"><span className="record-cell-label">Type</span>{a.data?.asset_class || 'Asset'}</span>
              <span><span className="record-cell-label">Condition</span><span className={`status ${a.data?.condition || 'closed'}`}>{label(a.data?.condition)}</span></span>
              <span className="amg-row-value"><span className="record-cell-label">Value</span>{ugx(a.data?.value_ugx)}</span>
              <span className={`amg-row-survey${next !== null && next < 0 ? ' is-overdue' : next !== null && next <= 30 ? ' is-soon' : ''}`}><span className="record-cell-label">Next survey</span>{surveyText(next)}</span>
            </button>;
          })}
        </div>}
        {!list.loading && !list.error && !shown.length && <div className="empty"><h3>{assets.length || search ? 'No assets match this view.' : 'No assets in the portfolio yet.'}</h3><p>{assets.length || search ? 'Clear the search or choose another condition above.' : 'Start with the asset register extract and condition assessment outline in Documents. Register a real asset, record survey evidence, review condition and agree the next intervention.'}</p></div>}
      </section>}

      <aside className="amg-v2-side">
        {manages && (current ? <AssetDetail key={`${current.id}:${current.version}`} backend={backend} profile={profile} asset={current} onClose={() => setSelected('')} onSaved={list.reload} />
          : <section className="amg-card-panel x-glass" aria-label="Survey schedule">
            <header><h2>Survey schedule</h2></header>
            {due.length ? <ol className="amg-due">{due.map(a => { const d = daysUntil(a.data.next_survey)!; return <li key={a.id}>
              <button type="button" onClick={() => setSelected(a.id)}><strong>{a.title}</strong><small>{dayMonth(String(a.data.next_survey))} · {a.data.location}</small></button>
              <span className={`amg-due-chip${d < 0 ? ' is-overdue' : d <= 14 ? ' is-soon' : ''}`}>{d < 0 ? `${-d}d overdue` : d === 0 ? 'Today' : `${d}d`}</span></li>; })}</ol>
              : <p className="muted">No condition surveys due in the next 30 days.</p>}
          </section>)}
        <section className="amg-card-panel x-glass amg-approvals" aria-labelledby="amg-approvals">
          <header><h2 id="amg-approvals">Waiting on approval</h2><button type="button" className="link-button amg-link" onClick={onOpenRequests}>All →</button></header>
          {decisions.length ? <div className="approval-list">
            {decisions.slice(0, 3).map(r => <ApprovalCard key={r.id} onDecide={onDecide} a={{
              id: r.id, kind: r.kind as Approval['kind'], title: r.payload.title, requester: r.requester_name, amountUgx: r.amount_ugx,
              submittedAt: formatViewerDate(r.created_at, timeZone, false), step: r.current_step, steps: r.steps, waitingOn: r.waiting_on,
            }} />)}
          </div> : <p className="muted">{waitingElsewhere ? `Nothing needs you. ${waitingElsewhere} Asset Management request${waitingElsewhere === 1 ? ' is' : 's are'} with another approver.` : 'Nothing in Asset Management is waiting on approval.'}</p>}
        </section>
      </aside>
    </div>

    <div className="amg-v2-trio">
      {manages && <section className="amg-card-panel x-glass" aria-labelledby="amg-types">
        <header><h2 id="amg-types">Value by asset type</h2></header>
        {byType.length ? <ul className="amg-types">{byType.map(([type, total]) => <li key={type}>
          <span>{type}</span>
          <span className="amg-type-bar" aria-hidden="true"><i style={{ width: `${value ? Math.max(2, Math.round(total / value * 100)) : 0}%` }} /></span>
          <strong>{short(total)}</strong>
        </li>)}</ul> : <p className="muted">Values appear once assets are registered.</p>}
      </section>}

      <section className="amg-card-panel x-glass" aria-labelledby="amg-assignments">
        <header><h2 id="amg-assignments">Assignments</h2><button type="button" className="link-button amg-link" onClick={onOpenProjects}>All projects →</button></header>
        {amgProjects.length ? <ul className="amg-assignments">{amgProjects.map(p => {
          const spent = p.budget_ugx ? Math.min(100, Math.round((p.actual_ugx || 0) / p.budget_ugx * 100)) : 0; const next = nextMilestone(p.code); const note = latestNote(p.code);
          return <li key={p.code}>
            <strong><span className="code">{p.code}</span>{p.title}</strong>
            <div className="amg-bars">
              <span>Progress</span><span className="amg-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, p.progress))} aria-label={`${p.code} progress`}><i style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }} /></span><b>{p.progress}%</b>
              {p.budget_ugx ? <><span>Spend</span><span className="amg-bar is-spend" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={spent} aria-label={`${p.code} budget spent`}><i style={{ width: `${spent}%` }} /></span><b>{spent}%</b></> : null}
            </div>
            <small>
              {p.budget_ugx ? `${ugx(p.actual_ugx || 0)} of ${short(p.budget_ugx)} spent · ` : ''}
              {next ? `Next: ${next.title}, ${dayMonth(String(next.due_on))}` : note ? `Latest field note ${formatViewerDate(note.captured_at, timeZone, false)}: ${(note.note || 'Site note').split(/\r?\n/)[0].slice(0, 60)}` : 'No field survey notes yet'}
            </small>
          </li>;
        })}</ul> : <p className="muted">No Asset Management assignments in view. Use the Understand, Manage, Invest, Digitise, Protect and Grow reference stages to shape a project brief, then agree milestones and review evidence in Projects.</p>}
      </section>

      <section className="amg-card-panel x-glass" aria-labelledby="amg-docs">
        <header><h2 id="amg-docs">Documents</h2></header>
        {working.length ? <ul className="amg-doc-list">{working.slice(0, 3).map(d => <li key={d.id}>
          <strong>{d.title}</strong><small className="doc-no">{d.doc_no} · {d.status === 'in_review' ? 'in review' : 'draft'}</small>
        </li>)}</ul> : <p className="muted">No drafts or documents in review. Start from a condition assessment, lifecycle cost summary or business case in Documents, then submit the numbered draft for review and authorised release.</p>}
        <footer><button type="button" className="link-button amg-link" onClick={onOpenDocuments}>Asset Management documents →</button></footer>
      </section>
    </div>
  </div>;
}

function AssetDetail({ backend, profile, asset, onClose, onSaved }: { backend: Backend; profile: Snapshot['profile']; asset: Asset; onClose: () => void; onSaved: () => void }) {
  const surveys = [...(asset.data?.surveys || [])].sort((a, b) => b.date.localeCompare(a.date));
  return <section className="amg-card-panel x-glass amg-detail" aria-label="Asset details">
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
      : <p className="muted">No surveys recorded yet. Use the asset condition survey procedure to collect observations and evidence, record the condition here, then review the intervention and next survey date.</p>}
  </section>;
}
