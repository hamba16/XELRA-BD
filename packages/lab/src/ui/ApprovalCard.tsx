import { useState } from 'react';
import { DecisionToast, useUndoDecision } from './UndoDecision';

export interface Approval {
  id: string; kind: 'expense' | 'leave' | 'requisition' | 'booking' | 'site-visit';
  title: string; requester: string; amountUgx?: number; submittedAt: string;
  step: number; steps: number; waitingOn: string; docNo?: string;
}
const KIND = { expense: 'Expense', leave: 'Leave', requisition: 'Purchase', booking: 'Booking', 'site-visit': 'Site visit' } as const;
const ugx = (n: number) => 'UGX ' + new Intl.NumberFormat('en-UG').format(n);

/** Progress ring: one arc per step, filled in the lens colour. Echoes the mark without decorating. */
function StepRing({ done, total }: { done: number; total: number }) {
  const r = 11, c = 2 * Math.PI * r, seg = c / total, gap = total > 1 ? 3 : 0;
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" role="img" aria-label={`Step ${Math.min(done + 1, total)} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <circle key={i} cx="14" cy="14" r={r} fill="none" strokeWidth="3" transform="rotate(-90 14 14)"
          stroke={i < done ? 'var(--lens)' : 'var(--hairline)'} strokeDasharray={`${seg - gap} ${c - seg + gap}`} strokeDashoffset={-i * seg} />
      ))}
    </svg>
  );
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join('');

/** feature: the home page's large decision card (who asked, how long it has waited, the amount). */
export function ApprovalCard({ a, onDecide, feature = false, waitingDays }: {
  a: Approval; onDecide: (id: string, approve: boolean, comment?: string) => Promise<void>; feature?: boolean; waitingDays?: number;
}) {
  const [busy, setBusy] = useState<null | 'approve' | 'reject'>(null);
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const decision = useUndoDecision();
  function go(approve: boolean) {
    if (decision.pending || busy) return;
    decision.schedule(approve ? 'Approval' : 'Send back', async () => {
      setBusy(approve ? 'approve' : 'reject');
      try { await onDecide(a.id, approve, approve ? undefined : reason); } finally { setBusy(null); }
    });
  }
  return (
    <><div className="row-collapse" data-open={!decision.pending} data-decision={decision.pending ? (decision.label === 'Approval' ? 'approve' : 'return') : undefined}><div><article className={`approval-card${feature ? ' is-feature' : ''}`} aria-labelledby={`t-${a.id}`}>
      {feature ? <>
      <div className="approval-person">
        <span className="approval-avatar" aria-hidden="true">{initials(a.requester)}</span>
        <span className="approval-who"><strong>{a.requester}</strong><small>{KIND[a.kind]} · submitted {a.submittedAt}</small></span>
        {waitingDays != null && waitingDays > 0 && <span className="approval-age">Waiting {waitingDays} day{waitingDays === 1 ? '' : 's'}</span>}
      </div>
      <div className="approval-headline">
        <h3 id={`t-${a.id}`}>{a.title}{a.docNo && <> <span className="doc-no">{a.docNo}</span></>}</h3>
        {a.amountUgx != null && <strong className="approval-amount"><span className="ccy">UGX</span> {ugx(a.amountUgx).replace(/^UGX /, '')}</strong>}
      </div>
      </> : <header>
        <StepRing done={a.step - 1} total={a.steps} />
        <div className="approval-copy">
          <div className="approval-meta">{KIND[a.kind]} from {a.requester}{a.docNo && <> <span className="doc-no">{a.docNo}</span></>}</div>
          <h3 id={`t-${a.id}`}>{a.title}</h3>
        </div>
        {a.amountUgx != null && <strong className="approval-amount"><span className="ccy">UGX</span> {ugx(a.amountUgx).replace(/^UGX /, '')}</strong>}
      </header>}
      {rejecting ? (
        <div className="approval-reason">
          <label>Tell {a.requester} what to change
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} />
          </label>
          <div className="actions">
            <button disabled={!reason.trim() || busy !== null} onClick={() => go(false)}>Send back</button>
            <button onClick={() => setRejecting(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="actions">
          <button className="primary" onClick={() => go(true)} disabled={busy !== null}>
            {busy === 'approve' ? 'Approving' : 'Approve'}
          </button>
          <button onClick={() => setRejecting(true)} disabled={busy !== null}>Send back</button>
          <span className="approval-waiting">{feature ? `Step ${Math.min(a.step, a.steps)} of ${a.steps} · waiting on ${a.waitingOn}` : `Waiting on ${a.waitingOn} · ${a.submittedAt}`}</span>
        </div>
      )}
    </article></div></div><DecisionToast decision={decision} /></>
  );
}
