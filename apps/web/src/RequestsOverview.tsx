import type { Backend, Snapshot } from "./data";
import { useRpc } from "./workflow-ui";
import { FigureRow, Panel } from "./design/PageParts";
import { ApprovalCard, type Approval } from "../../../packages/lab/src/ui/ApprovalCard";
import { formatViewerDate, useCountryContext } from "./CountryContext";

/* The top of the Requests page: what needs you, what you are waiting for, and who covers approvals.
   Delegation is enforced in the database (approvals.delegations, at most five days); there is no screen to set it yet,
   so the panel says so rather than pretending. */
export default function RequestsOverview({ backend, data, onDecide }: {
  backend: Backend; data: Snapshot; onDecide: (id: string, approve: boolean, comment?: string) => Promise<void>;
}) {
  const { timeZone } = useCountryContext();
  const me = data.profile.id;
  const waiting = data.requests.filter(r => r.status === "pending" && r.can_decide);
  const mine = data.requests.filter(r => r.requester === me && r.status === "pending");
  const sentBack = data.requests.filter(r => r.requester === me && r.status === "rejected");
  const attention = useRpc<{ orphaned_count: number }>(backend, "approval_attention");
  const decides = data.profile.permissions.some(p => ["expense.approve.central", "expense.depthead", "expense.approve.fm", "generic.approve", "leave.approve"].includes(p));
  return <div className="calm-page">
    <FigureRow items={[
      { label: "Waiting on me", value: waiting.length, alert: waiting.length > 0 },
      { label: "My open requests", value: mine.length },
      { label: "No eligible approver", value: attention.error ? "—" : attention.data?.orphaned_count ?? "…", alert: (attention.data?.orphaned_count || 0) > 0 },
      { label: "Sent back to me", value: sentBack.length },
    ]} />
    {(waiting.length > 0 || decides) && <div className="calm-row">
      <Panel id="requests-waiting" title="Waiting on me">
        {waiting.length ? <div className="approval-list calm-approvals">
          {waiting.slice(0, 3).map(r => <ApprovalCard key={r.id} onDecide={onDecide} a={{
            id: r.id, kind: r.kind as Approval["kind"], title: r.payload.title, requester: r.requester_name, amountUgx: r.amount_ugx,
            submittedAt: formatViewerDate(r.created_at, timeZone, false), step: r.current_step, steps: r.steps, waitingOn: r.waiting_on,
          }} />)}
          {waiting.length > 3 && <p className="calm-empty">{waiting.length - 3} more below in the history.</p>}
        </div> : <p className="calm-empty">Nothing is waiting on you.</p>}
      </Panel>
      <Panel id="requests-cover" title="Cover and delegation" quiet>
        <ul className="calm-list">
          <li><span><strong>Engineering</strong><small>Approves when Engineering management is away</small></span><span className="calm-meta">Pro-Consultant</span></li>
          <li><span><strong>Cover approvals</strong><small>Then they reroute to the next approver</small></span><span className="calm-meta">Expire after 5 days</span></li>
        </ul>
        <p className="calm-empty">Setting your own cover from XELRA is not connected yet. Ask the IT Administrator to record it.</p>
      </Panel>
    </div>}
  </div>;
}
