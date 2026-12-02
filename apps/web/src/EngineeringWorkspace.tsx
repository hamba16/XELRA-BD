import type { Snapshot } from './data';

/* Engineering home: a delivery board. Engineering is about projects on site, drawings and reports moving
   through review, and field notes. Asset Management (AssetWorkspace) is about a portfolio of assets and
   their condition. The two homes deliberately look and read differently. Read-only: every number comes
   from the snapshot the database already scoped for this person. */

const ugx = (n: number) => `UGX ${n >= 1e9 ? `${(n / 1e9).toFixed(2)}bn` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}m` : n.toLocaleString('en-GB')}`;

export default function EngineeringWorkspace({ data, onOpenDocuments, onOpenProjects, onNewFieldReport }: {
  data: Snapshot; onOpenDocuments: () => void; onOpenProjects: () => void; onNewFieldReport: () => void;
}) {
  const projects = data.projects.filter(p => p.division === 'ENG');
  const docs = data.documents.filter(d => d.division === 'ENG');
  const stage = (s: string) => docs.filter(d => d.status === s).length;
  const typeOf = (no: string) => no.split('-')[3];
  const drawings = docs.filter(d => typeOf(d.doc_no) === 'DWG').length;
  const pending = data.requests.filter(r => r.division === 'ENG' && r.status === 'pending').length;
  const budget = projects.reduce((s, p) => s + (p.budget_ugx || 0), 0), actual = projects.reduce((s, p) => s + (p.actual_ugx || 0), 0);
  const health = (p: typeof projects[number]) => {
    if (!p.budget_ugx) return { key: 'closed', text: 'No budget' };
    const spent = p.actual_ugx / p.budget_ugx * 100;
    return spent <= p.progress + 5 ? { key: 'good', text: 'On track' } : spent <= p.progress + 15 ? { key: 'fair', text: 'Watch' } : { key: 'critical', text: 'Over spend' };
  };

  return <div className="eng-module">
    <section className="eng-hero" aria-label="Engineering delivery at a glance">
      <div className="eng-hero-copy">
        <p className="eyebrow">Engineering · Delivery</p>
        <h2>{projects.length} live project{projects.length === 1 ? '' : 's'} on the board</h2>
        <p>Programme, spend and the drawings and reports moving through review.</p>
      </div>
      <dl className="eng-kpis">
        <div><dt>Budget in delivery</dt><dd>{budget ? ugx(budget) : '—'}</dd></div>
        <div><dt>Spent to date</dt><dd>{budget ? `${Math.round(actual / budget * 100)}%` : '—'}</dd></div>
        <div><dt>Drawings issued</dt><dd>{drawings}</dd></div>
        <div><dt>Approvals pending</dt><dd>{pending}</dd></div>
      </dl>
    </section>

    <div className="eng-grid">
      <section className="x-glass eng-panel" aria-label="Project delivery board">
        <div className="amg-section-head"><h3>Delivery board</h3><button type="button" onClick={onOpenProjects}>All projects</button></div>
        {projects.length ? <ul className="eng-board">
          {projects.map(p => { const h = health(p); const spent = p.budget_ugx ? Math.min(100, Math.round(p.actual_ugx / p.budget_ugx * 100)) : 0; return <li key={p.code}>
            <div className="eng-board-head"><span className="code">{p.code}</span><strong>{p.title}</strong><span className={`status ${h.key}`}>{h.text}</span></div>
            <div className="eng-bars">
              <span>Progress</span><span className="eng-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, p.progress)} aria-label={`${p.code} progress`}><i style={{ width: `${Math.min(100, p.progress)}%` }} /></span><b>{p.progress}%</b>
              <span>Spend</span><span className="eng-bar is-spend" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={spent} aria-label={`${p.code} budget spent`}><i style={{ width: `${spent}%` }} /></span><b>{spent}%</b>
            </div>
          </li>; })}
        </ul> : <p className="muted">No Engineering projects are in view for your profile.</p>}
      </section>

      <aside className="eng-side">
        <section className="x-glass eng-panel" aria-label="Document pipeline">
          <h3>Drawings and reports</h3>
          <ol className="eng-pipeline">
            <li><b>{stage('draft')}</b><span>Draft</span></li>
            <li><b>{stage('in_review')}</b><span>In review</span></li>
            <li><b>{stage('released')}</b><span>Released</span></li>
          </ol>
          <button type="button" onClick={onOpenDocuments}>Open Engineering documents</button>
        </section>
        <section className="x-glass eng-panel" aria-label="Site work">
          <h3>Site work</h3>
          <p className="muted">Capture site diaries and issues offline; they send when you have signal.</p>
          <button type="button" className="primary" onClick={onNewFieldReport}>New field report</button>
        </section>
      </aside>
    </div>
  </div>;
}
