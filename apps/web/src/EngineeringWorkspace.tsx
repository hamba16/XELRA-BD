import { useEffect, useMemo, useState } from 'react';
import { CountUp } from './design/Animate';
import type { Backend, Snapshot } from './data';
import { RefreshButton } from './design/PageHero';
import { useRpc } from './workflow-ui';
import { formatViewerDate, useCountryContext } from './CountryContext';
import { ApprovalCard, type Approval } from '../../../packages/lab/src/ui/ApprovalCard';

/* Engineering, as the Central Director sees it: one red band that says "Engineering" the moment the page
   opens, then delivery, decisions, site follow-up, timesheets, documents and what is coming up.
   Asset Management (AssetWorkspace) is about a portfolio of assets and their condition; the two homes
   deliberately look and read differently. Every row comes from data the database already scoped for this
   person; a panel the profile may not read says so instead of guessing. */

type Milestone = { id: string; title: string; due_on: string | null; completed_at: string | null };
type FieldReport = { id: string; project: string; captured_at: string; note: string | null; photos?: unknown[] };
type Timesheet = { id: string; division?: string; status?: string; approval_status?: string | null; starts?: string; ends?: string; lines?: { hours?: number; project?: string | null }[] };
type Certificate = { id: string; title: string; division: string; expires_on: string | null; status?: string };
type Coming = { key: string; date: Date; title: string; meta: string; tone: 'milestone' | 'renewal' | 'overdue' };

const DAY = 86400000;
const ugx = (n: number) => `UGX ${n >= 1e9 ? `${(n / 1e9).toFixed(2)}bn` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}m` : n.toLocaleString('en-GB')}`;
const shortDate = (value: string | Date) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const firstLine = (text: string | null | undefined) => (text || 'Site note').split(/\r?\n/)[0].slice(0, 90);

export default function EngineeringWorkspace({ backend, data, onOpenDocuments, onOpenProjects, onOpenRequests, onOpenFieldReports, onNewFieldReport, onOpenTimesheets, onDecide, onRefresh }: {
  backend: Backend; data: Snapshot;
  onOpenDocuments: () => void; onOpenProjects: () => void; onOpenRequests: () => void; onOpenFieldReports: () => void; onNewFieldReport: () => void; onOpenTimesheets: () => void;
  onDecide: (id: string, approve: boolean, comment?: string) => Promise<void>; onRefresh?: () => void;
}) {
  const { timeZone } = useCountryContext();
  const projects = data.projects.filter(p => p.division === 'ENG');
  const codes = useMemo(() => new Set(projects.map(p => p.code)), [projects]);
  const docs = data.documents.filter(d => d.division === 'ENG');
  const working = docs.filter(d => d.status === 'in_review' || d.status === 'draft')
    .sort((a, b) => (a.status === b.status ? String(b.created_at || '').localeCompare(String(a.created_at || '')) : a.status === 'in_review' ? -1 : 1));
  const decisions = data.requests.filter(r => r.division === 'ENG' && r.status === 'pending' && r.can_decide);
  const waitingElsewhere = data.requests.filter(r => r.division === 'ENG' && r.status === 'pending' && !r.can_decide).length;
  const budget = projects.reduce((s, p) => s + (p.budget_ugx || 0), 0), actual = projects.reduce((s, p) => s + (p.actual_ugx || 0), 0);
  const avgProgress = projects.length ? Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length) : 0;
  const health = (p: typeof projects[number]) => {
    if (!p.budget_ugx) return { key: 'closed', text: 'No budget' };
    const spent = p.actual_ugx / p.budget_ugx * 100;
    return spent <= p.progress + 5 ? { key: 'good', text: 'On track' } : spent <= p.progress + 15 ? { key: 'fair', text: 'Watch' } : { key: 'critical', text: 'Over spend' };
  };
  const onTrack = projects.filter(p => health(p).key === 'good').length;

  // Milestones live on each project's detail record.
  const [milestones, setMilestones] = useState<Record<string, Milestone[]>>({});
  const codeList = projects.map(p => p.code).join(',');
  useEffect(() => {
    let current = true;
    void Promise.all(codeList.split(',').filter(Boolean).map(code =>
      backend.rpc('project_detail', { p_code: code })
        .then(r => [code, ((r as { milestones?: Milestone[] }).milestones || [])] as const)
        .catch(() => [code, []] as const),
    )).then(rows => { if (current) setMilestones(Object.fromEntries(rows)); });
    return () => { current = false; };
  }, [backend, codeList]);
  const nextMilestone = (code: string) => (milestones[code] || []).filter(m => !m.completed_at && m.due_on)
    .sort((a, b) => String(a.due_on).localeCompare(String(b.due_on)))[0];

  const reports = useRpc<{ items: FieldReport[] }>(backend, 'field_report_page', { p_offset: 0 });
  const engReports = (reports.data?.items || []).filter(r => codes.has(r.project));
  const reportsThisWeek = engReports.filter(r => Date.now() - new Date(r.captured_at).getTime() < 7 * DAY).length;

  const timesheets = useRpc<Timesheet[]>(backend, 'timesheet_page');
  const toApprove = (timesheets.data || []).filter(t => (!t.division || t.division === 'ENG') && t.approval_status === 'pending');
  const hours = (t: Timesheet) => (t.lines || []).reduce((s, l) => s + Number(l.hours || 0), 0);

  const certificates = useRpc<Certificate[]>(backend, 'register_page', { p_module: 'certifications', p_search: '', p_offset: 0 });
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const coming: Coming[] = [
    ...projects.flatMap(p => (milestones[p.code] || []).filter(m => !m.completed_at && m.due_on).map(m => {
      const date = new Date(String(m.due_on));
      return { key: `m-${m.id}`, date, title: m.title, meta: `${p.code} milestone${date < today ? ' · overdue' : ''}`, tone: date < today ? 'overdue' as const : 'milestone' as const };
    })),
    ...(certificates.data || []).filter(c => c.expires_on && (c.division === 'ENG' || c.division === 'COR')).map(c => {
      const date = new Date(String(c.expires_on));
      const days = Math.round((date.getTime() - today.getTime()) / DAY);
      return { key: `c-${c.id}`, date, title: c.title, meta: days < 0 ? `Expired ${-days} day${days === -1 ? '' : 's'} ago` : `Renewal due in ${days} day${days === 1 ? '' : 's'}`, tone: days < 0 ? 'overdue' as const : 'renewal' as const };
    }).filter(c => c.date.getTime() - today.getTime() <= 60 * DAY),
  ].sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 4);

  return <div className="eng-v2">
    <section className="eng-band x-glass" aria-labelledby="eng-title">
      <div className="eng-band-head">
        <h1 id="eng-title" className="eng-band-name">Engineering</h1>
        {onRefresh && <RefreshButton onClick={onRefresh} />}
      </div>
      <div className="eng-band-stats">
        <button type="button" className="eng-stat" onClick={onOpenProjects} title={projects.length ? `${onTrack} of ${projects.length} projects on track` : undefined}>
          <span>Projects on track</span><strong>{projects.length ? <CountUp value={onTrack} /> : '—'}</strong></button>
        <button type="button" className="eng-stat" onClick={onOpenProjects} title={budget ? `${avgProgress}% of the work is done` : undefined}>
          <span>Budget burn</span><strong>{budget ? <CountUp value={`${Math.round(actual / budget * 100)}%`} /> : '—'}</strong></button>
        <button type="button" className={`eng-stat${decisions.length ? ' is-key' : ''}`} onClick={onOpenRequests}>
          <span>Approvals waiting</span><strong><CountUp value={decisions.length} /></strong></button>
        <button type="button" className="eng-stat" onClick={onOpenFieldReports}>
          <span>Site reports this week</span><strong>{reports.error ? '—' : <CountUp value={reportsThisWeek} />}</strong></button>
      </div>
    </section>

    <div className="eng-v2-row">
      <section className="eng-card x-glass eng-delivery" aria-labelledby="eng-delivery">
        <header><h2 id="eng-delivery">Delivery board</h2><button type="button" className="link-button eng-link" onClick={onOpenProjects}>All projects →</button></header>
        {projects.length ? <ul className="eng-board">
          {projects.map(p => {
            const h = health(p); const spent = p.budget_ugx ? Math.min(100, Math.round(p.actual_ugx / p.budget_ugx * 100)) : 0; const next = nextMilestone(p.code);
            return <li key={p.code}>
              <div className="eng-board-head"><span className="code">{p.code}</span><strong>{p.title}</strong><span className={`status ${h.key}`}>{h.text}</span></div>
              <div className="eng-bars">
                <span>Progress</span><span className="eng-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, p.progress)} aria-label={`${p.code} progress`}><i style={{ width: `${Math.min(100, p.progress)}%` }} /></span><b>{p.progress}%</b>
                <span>Spend</span><span className="eng-bar is-spend" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={spent} aria-label={`${p.code} budget spent`}><i style={{ width: `${spent}%` }} /></span><b>{spent}%</b>
              </div>
              <p className="eng-board-foot">
                {p.budget_ugx ? <span>{ugx(p.actual_ugx || 0)} of {ugx(p.budget_ugx).replace(/^UGX /, '')} spent</span> : null}
                <span>{next ? <>Next milestone: <strong>{next.title}</strong> · {shortDate(String(next.due_on))}</> : 'No upcoming milestone set'}</span>
              </p>
            </li>;
          })}
        </ul> : <p className="muted">No Engineering projects are in view for your profile. Start with the sector delivery gates in Documents, then use Projects to agree a real scope, milestones and evidence before tracking delivery.</p>}
      </section>

      <section className="eng-card x-glass eng-approvals" aria-labelledby="eng-approvals">
        <header><h2 id="eng-approvals">Waiting on approval</h2><button type="button" className="link-button eng-link" onClick={onOpenRequests}>All →</button></header>
        {decisions.length ? <div className="approval-list">
          {decisions.slice(0, 3).map(r => <ApprovalCard key={r.id} onDecide={onDecide} a={{
            id: r.id, kind: r.kind as Approval['kind'], title: r.payload.title, requester: r.requester_name, amountUgx: r.amount_ugx,
            submittedAt: formatViewerDate(r.created_at, timeZone, false), step: r.current_step, steps: r.steps, waitingOn: r.waiting_on,
          }} />)}
          {decisions.length > 3 && <p className="muted">{decisions.length - 3} more in Requests.</p>}
        </div> : <p className="muted">{waitingElsewhere ? `Nothing needs you. ${waitingElsewhere} Engineering request${waitingElsewhere === 1 ? ' is' : 's are'} with another approver.` : 'Nothing in Engineering is waiting on approval.'}</p>}
      </section>
    </div>

    <div className="eng-v2-trio">
      <section className="eng-card x-glass" aria-labelledby="eng-site">
        <header><h2 id="eng-site">Site follow-up</h2>{engReports.length > 0 && <span className="eng-count">{reportsThisWeek} this week</span>}</header>
        {reports.error ? <p className="muted">Site reports are not available for your profile.</p>
          : engReports.length ? <ul className="eng-list">{engReports.slice(0, 3).map(r => <li key={r.id}>
            <strong>{firstLine(r.note)}</strong><small>{r.project} · {formatViewerDate(r.captured_at, timeZone, false)}{r.photos?.length ? ` · ${r.photos.length} photo${r.photos.length === 1 ? '' : 's'}` : ''}</small>
          </li>)}</ul>
          : !reports.loading && <p className="muted">No site reports yet. Use the site inspection or diary outline in Documents, capture observations and photos in Field reports, then sync and review the confirmed record.</p>}
        <footer><button type="button" className="link-button eng-link" onClick={onOpenFieldReports}>All field reports →</button><button type="button" onClick={onNewFieldReport}>New field report</button></footer>
      </section>

      <section className="eng-card x-glass" aria-labelledby="eng-time">
        <header><h2 id="eng-time">Timesheets</h2></header>
        {timesheets.error ? <p className="muted">Timesheets are not available for your profile.</p>
          : toApprove.length ? <ul className="eng-list">{toApprove.slice(0, 3).map(t => <li key={t.id} className="is-row">
            <span>{t.starts && t.ends ? `${shortDate(t.starts)} – ${shortDate(t.ends)}` : 'Timesheet'}</span><strong>{hours(t)} h</strong>
          </li>)}</ul>
          : !timesheets.loading && <p className="muted">No timesheets waiting for approval.</p>}
        <footer><button type="button" className="link-button eng-link" onClick={onOpenTimesheets}>Review in People →</button></footer>
      </section>

      <section className="eng-card x-glass" aria-labelledby="eng-docs">
        <header><h2 id="eng-docs">Documents</h2></header>
        {working.length ? <ul className="eng-list">{working.slice(0, 3).map(d => <li key={d.id}>
          <strong>{d.title}</strong><small className="doc-no">{d.doc_no} · {d.status === 'in_review' ? 'in review' : 'draft'}</small>
        </li>)}</ul> : <p className="muted">No drafts or documents in review. Documents offers inspection reports, test reports and design review outlines. Adapt an outline into a numbered draft, submit it for review, then release it with authority.</p>}
        <footer><button type="button" className="link-button eng-link" onClick={onOpenDocuments}>Engineering documents →</button></footer>
      </section>
    </div>

    <section className="eng-card x-glass eng-coming" aria-labelledby="eng-coming">
      <h2 id="eng-coming">Coming up</h2>
      {coming.length ? <ul>{coming.map(c => <li key={c.key} className={`is-${c.tone}`}>
        <strong>{shortDate(c.date)} · {c.title}</strong><small>{c.meta}</small>
      </li>)}</ul> : <p className="muted">No milestones or certificate renewals in the next 60 days.</p>}
    </section>
  </div>;
}
