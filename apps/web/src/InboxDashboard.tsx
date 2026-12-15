import { useState, type ReactNode } from "react";
import { WorkbenchTabs, type WorkbenchTab } from "./design/WorkbenchTabs";

type View = "overview" | "records" | "activity" | "evidence";

/** Composition only: the caller owns scope, permission checks and workflow callbacks. */
export function InboxDashboard({ context, pending, queueCount, refreshing, onRefresh, signals, actionCentre,
  decisions, attention, overview, records, recordCount, activity, evidence, documentCount, quickActions }: {
  context: string; pending: number; queueCount: number; refreshing: boolean; onRefresh: () => void;
  signals?: ReactNode; actionCentre: ReactNode; decisions: ReactNode; attention?: ReactNode;
  overview: ReactNode; records?: ReactNode; recordCount: number; activity: ReactNode;
  evidence?: ReactNode; documentCount: number; quickActions?: ReactNode;
}) {
  const [view, setView] = useState<View>("overview");
  const tabs: WorkbenchTab<View>[] = [
    { value: "overview", label: "Overview", content: overview },
    ...(records ? [{ value: "records" as const, label: "Records", count: recordCount, content: records }] : []),
    { value: "activity", label: "Activity", content: activity },
    ...(evidence ? [{ value: "evidence" as const, label: "Evidence", count: documentCount, content: evidence }] : []),
  ];
  return <div className="operational-dashboard">
    <section className="dashboard-command" aria-label="Workspace context">
      <div><p className="eyebrow">Current scope</p><strong>{context}</strong>
        <p>Loaded authorised records · {queueCount ? `${queueCount} field reports saved on this device` : "Field queue clear"}</p></div>
      <div className="actions"><span className="status">{pending ? `${pending} awaiting your decision` : "No decisions waiting"}</span>
        <button type="button" onClick={onRefresh} disabled={refreshing}>{refreshing ? "Refreshing…" : "Refresh workspace"}</button></div>
    </section>
    {signals}
    <section className="dashboard-split" aria-label="Priorities and follow-up">
      <div className="dashboard-primary">{decisions}</div>
      <div className="dashboard-secondary">{actionCentre}{attention}</div>
    </section>
    <section className="dashboard-workbench" aria-labelledby="dashboard-workbench-heading">
      <header className="section-heading"><div><p className="eyebrow">Workspace detail</p><h2 id="dashboard-workbench-heading">Operational workbench</h2></div>
        <p>Explore the records behind this view.</p></header>
      <WorkbenchTabs key={context} label="Home workbench" value={view} onChange={setView} tabs={tabs} />
    </section>
    {quickActions}
  </div>;
}
