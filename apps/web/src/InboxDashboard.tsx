import { LoadingState } from "./workflow-ui";
import { lazy, Suspense } from "react";
import { ApprovalCard, type Approval } from "../../../packages/lab/src/ui/ApprovalCard";
import type { Lens } from "../../../packages/lab/src/ui/LensSwitcher";
import type { Backend, Division, Snapshot } from "./data";
import { WorkspaceIcon } from "./WorkspaceMotifs";
import { RequestWorkspace } from "./RequestWorkspace";
import { EmptyState } from "./design/EmptyState";
import { formatViewerDate, useCountryContext } from "./CountryContext";
const NotificationHistory = lazy(() => import("./BusinessWorkspace").then(m => ({ default: m.NotificationHistory })));
const OperationalOverview = lazy(() => import("./BusinessWorkspace").then(m => ({ default: m.OperationalOverview })));
const Empty = ({ title, text }: { title: string; text: string }) => <EmptyState title={title} body={text} />;
export interface DashboardAction { label: string; description: string; icon: string; run: () => void }
export function InboxDashboard({ backend, data, lens, queueCount, dashboardActions, refresh, setMessage, setError }: {
  backend: Backend; data: Snapshot; lens: Lens; queueCount: number; dashboardActions: DashboardAction[];
  refresh: () => Promise<void>; setMessage: (message: string) => void; setError: (message: string) => void;
}) {
  const { timeZone } = useCountryContext();
  const profileId = data.profile.id;
  const inLens = (row: { division: string }) => lens === "combined" || row.division === (lens === "eng" ? "ENG" : "AMG");
  const projects = data.projects.filter(inLens), requests = data.requests.filter(inLens);
  const pending = requests.filter(row => row.status === "pending" && row.can_decide);
  const divisionLabels: Record<Division, string> = { ENG: "Engineering", AMG: "Asset Management", COR: "Corporate" };
  const projectCounts = new Map<Division, number>();
  for (const project of projects) projectCounts.set(project.division, (projectCounts.get(project.division) ?? 0) + 1);
  const projectDivisionRows = (["ENG", "AMG", "COR"] as const).flatMap(division => {
    const count = projectCounts.get(division);
    return count ? [{ division, label: divisionLabels[division], count }] : [];
  });
  return (
<>
              <section className="summary" aria-label="Workspace summary">
                <div className="summary-card">
                  <span className="summary-icon" aria-hidden="true"><WorkspaceIcon name="projects" /></span>
                  <div>
                    <p>Projects in view</p>
                    <strong>{projects.length}</strong>
                    <small>Authorised project register</small>
                  </div>
                </div>
                <div className="summary-card">
                  <span className="summary-icon" aria-hidden="true"><WorkspaceIcon name="clock" /></span>
                  <div>
                    <p>Waiting on you</p>
                    <strong>{pending.length}</strong>
                    <small>Decisions ready to make</small>
                  </div>
                </div>
                <div className="summary-card">
                  <span className="summary-icon" aria-hidden="true"><WorkspaceIcon name="documents" /></span>
                  <div>
                    <p>Your open requests</p>
                    <strong>
                      {
                        requests.filter(
                          (r) =>
                            r.requester === profileId &&
                            r.status === "pending",
                        ).length
                      }
                    </strong>
                    <small>Follow progress below</small>
                  </div>
                </div>
                <div className="summary-card">
                  <span className="summary-icon" aria-hidden="true"><WorkspaceIcon name="sync" /></span>
                  <div>
                    <p>Field queue</p>
                    <strong>{queueCount}</strong>
                    <small>
                      {queueCount
                        ? "Saved on this device"
                        : "Nothing waiting to sync"}
                    </small>
                  </div>
                </div>
              </section>
              <div className="dashboard-priority-grid">
              <section className="dashboard-decisions" aria-labelledby="decisions-heading">
              <div className="section-heading">
                <h2 id="decisions-heading">
                  Waiting on you <span>{pending.length}</span>
                </h2>
              </div>
              <div className="approval-list">
                {pending.length ? (
                  pending.map((r) => (
                    <ApprovalCard
                      key={r.id}
                      a={{
                        id: r.id,
                        kind: r.kind as Approval["kind"],
                        title: r.payload.title,
                        requester: r.requester_name,
                        amountUgx: r.amount_ugx,
                        submittedAt: formatViewerDate(r.created_at, timeZone, false),
                        step: r.current_step,
                        steps: r.steps,
                        waitingOn: r.waiting_on,
                      }}
                      onDecide={async (id, approve, comment) => {
                        try {
                          await backend.rpc("decide_request", {
                            p_id: id,
                            p_approve: approve,
                            p_comment: comment || null,
                          });
                          setMessage(
                            approve
                              ? "Decision recorded."
                              : "Sent back with your reason.",
                          );
                          await refresh();
                        } catch (e) {
                          setError((e as Error).message);
                          throw e;
                        }
                      }}
                    />
                  ))
                ) : (
                  <Empty
                    title="Nothing waiting on you."
                    text="New decisions will appear here when they need your attention."
                  />
                )}
              </div>
              </section>
              <section className="dashboard-quick-actions" aria-labelledby="quick-actions-heading">
                <h2 id="quick-actions-heading">Quick actions</h2>
                <div className="quick-action-grid">
                  {dashboardActions.map((action) => {
                    return (
                      <button
                        className="quick-action"
                        key={action.label}
                        onClick={action.run}
                      >
                        <span className="quick-action-icon" aria-hidden="true">
                          <WorkspaceIcon name={action.icon} />
                        </span>
                        <span>
                          <strong>{action.label}</strong>
                          <small>{action.description}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
              </div>
              <div className="dashboard-context">
              <section className="matte dashboard-division" aria-labelledby="project-division-heading">
                <h2 id="project-division-heading">Projects by division</h2>
                <p>Authorised projects currently in your view, grouped by division.</p>
                {projectDivisionRows.length ? <ul className="dashboard-division-list">
                  {projectDivisionRows.map(({ division, label, count }) => (
                    <li key={division} data-division={division}>
                      <span>{label}</span>
                      <strong>{count}</strong>
                      <progress value={count} max={projects.length} aria-label={`${label} share of projects in view`} />
                    </li>
                  ))}
                </ul> : <p className="dashboard-division-empty">No project records are available in this view.</p>}
              </section>
              <Suspense fallback={<LoadingState label="Loading overview…" />}><OperationalOverview backend={backend} /></Suspense>
              <Suspense fallback={<LoadingState label="Loading notifications…" />}><NotificationHistory backend={backend} /></Suspense>
              </div>
              <RequestWorkspace
                key={`${profileId}-${lens}`}
                backend={backend}
                data={data}
                division={
                  lens === "combined" ? null : lens === "eng" ? "ENG" : "AMG"
                }
                onChanged={refresh}
              />
            </>
  );
}
