import { lazy, Suspense, useEffect, useState } from "react";
import { EmptyState } from "./design/EmptyState";
import { WORKSPACE_EMPTY_STATES } from "./reference/empty-states";
import { ClientDashboard, ClientPortfolio, ProjectDelivery } from './ClientWorkspace';
import DeliveryWork from './DeliveryWork';
import { ActivityFeed, WorkspaceLink } from './ActionCentre';
import { CHECKLIST_REFERENCES, checklistDraft } from "./reference/checklists";
const ChecklistReferencePicker = lazy(() => import("./ChecklistReferencePicker"));
import { CountryAssignment, CountryChip } from "./CountryControls";
import { isCountryCode } from "./country";
import { live, type Backend, type Snapshot } from "./data";
import { Action, DivisionField, LoadState, Records, RpcForm, Timeline, options, text, useRpc, type Field, type Row } from "./workflow-ui";
import { parseCsv } from "../../../packages/lab/src/lib/finance";
import { acknowledgementSla, type WorkingCalendar } from "../../../packages/lab/src/lib/working-calendar";
import { CountUp } from "./design/Animate";
import { WorkbenchTabs } from "./design/WorkbenchTabs";
import { Chip, DIVISION_NAME, DIVISION_TONE, FigureRow, Panel, Segmented, dayMonth, daysFromToday, ugxShort } from "./design/PageParts";

type Props = { backend: Backend; data: Snapshot; onChanged: () => void };
const titleField: Field = { name: "p_title", label: "Title", required: true };
const descriptionField: Field = { name: "p_description", label: "Description", type: "textarea", required: true };
const personOptions = (data: Snapshot) => data.people.map(p => ({ value: p.id, label: p.full_name }));
const label = (value: string) => value ? value[0].toUpperCase() + value.slice(1).replaceAll("_", " ") : "";
function Helpdesk(props: Props) {
  const { backend, data } = props, profile = data.profile;
  const [offset, setOffset] = useState(0), [status, setStatus] = useState("all"), [selected, setSelected] = useState(""), [view, setView] = useState<"open" | "resolved" | "all">("open");
  const list = useRpc<Row[]>(backend, "ticket_page", { p_offset: offset, p_status: status });
  const rows = list.data || [];
  const isOpen = (r: Row) => ["open", "acknowledged", "in_progress"].includes(String(r.status));
  const shown = rows.filter(r => view === "all" || (view === "open" ? isOpen(r) : !isOpen(r)));
  return <div className="calm-page">
    <FigureRow items={[
      { label: "Open tickets", value: list.error ? "—" : rows.filter(r => ["open", "acknowledged"].includes(String(r.status))).length },
      { label: "In progress", value: list.error ? "—" : rows.filter(r => r.status === "in_progress").length },
      { label: "Resolved", value: list.error ? "—" : rows.filter(r => ["resolved", "closed"].includes(String(r.status))).length },
    ]} />
    <div className="calm-row">
      <Panel id="help-tickets" title={profile.permissions.includes("helpdesk.manage") ? "Tickets" : "My tickets"} action={<Segmented label="Show tickets" value={view} options={[["open", "Open"], ["resolved", "Resolved"], ["all", "All"]]} onChange={setView} />}>
        <label>Ticket status<select value={status} onChange={e => { setStatus(e.target.value); setOffset(0); }}>{options(["all", "open", "acknowledged", "in_progress", "resolved", "closed"]).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <LoadState {...list} />
        {shown.length ? <Records state={list} rows={shown} columns={[["title", "Ticket"], ["status", "Status"], ["priority", "Priority"]]} onSelect={row => setSelected(String(row.id))} />
          : !list.loading && !list.error && <p className="calm-empty">{view === "open" ? "No open tickets. Anything you raise with IT appears here until it is resolved." : "No tickets in this view."}</p>}
        {(offset > 0 || rows.length >= 50) && <div className="actions"><button disabled={!offset} onClick={() => setOffset(n => n - 50)}>Previous tickets</button><button disabled={rows.length < 50} onClick={() => setOffset(n => n + 50)}>Next tickets</button></div>}
      </Panel>
      <Panel id="help-ask" title="Ask IT" quiet>
        <RpcForm backend={backend} profile={profile} name="create_ticket" title="Ask IT for help" fields={[titleField, descriptionField, { name: "p_category", label: "Category", required: true }]}
          build={v => ({ ...v, p_context: { page: location.pathname, browser: navigator.userAgent.slice(0, 500), version: "0.2.0" } })} onSaved={list.reload} submit="Send ticket" />
      </Panel>
    </div>
    {selected && <Panel id="help-ticket" title="Ticket" action={<button type="button" className="calm-link" onClick={() => setSelected("")}>Close</button>}><TicketDetail key={selected} {...props} id={selected} onChanged={list.reload} /></Panel>}
    {profile.permissions.includes("helpdesk.manage") && <Panel id="help-calendar" title="Support working calendar" quiet><details><summary>Configure support working hours</summary><RpcForm backend={backend} profile={profile} name="set_support_calendar" title="Configure support working hours" fields={[
      DivisionField(profile), { name: "zone", label: "IANA time zone", value: "Africa/Kampala", required: true },
      { name: "days", label: "Working weekdays (0 Sunday to 6 Saturday, comma separated)", required: true },
      { name: "start", label: "Start time (HH:MM)", required: true }, { name: "end", label: "End time (HH:MM)", required: true },
      { name: "minutes", label: "Minutes in one working day", type: "number", min: 1, max: 1440, required: true },
      { name: "holidays", label: "Holidays (YYYY-MM-DD, one per line)", type: "textarea" },
    ]} build={v => {
      const minute = (s: string) => { if (!/^\d{2}:\d{2}$/.test(s)) throw Error("Use HH:MM times."); const [h, m] = s.split(":").map(Number); if (h > 23 || m > 59) throw Error("Use a valid clock time."); return h * 60 + m; };
      const calendar: WorkingCalendar = { timeZone: v.zone, weekdays: Object.fromEntries(v.days.split(",").map(s => [s.trim(), [[minute(v.start), minute(v.end)]]])), workingDayMinutes: Number(v.minutes), holidays: v.holidays.split(/\r?\n/).map(s => s.trim()).filter(Boolean) };
      acknowledgementSla(1, new Date(), new Date(), calendar); return { p_division: v.p_division, p_calendar: calendar };
    }} onSaved={() => { list.reload(); setSelected(""); }} /></details></Panel>}
  </div>;
}
function TicketDetail({ backend, data, id, onChanged }: Props & { id: string }) {
  const detail = useRpc<{ ticket: Row; messages: Row[]; timeline: Row[]; calendar?: WorkingCalendar | null }>(backend, "ticket_detail", { p_id: id });
  const refresh = () => { detail.reload(); onChanged(); };
  const ticket = detail.data?.ticket;
  let sla = "Working calendar has not been configured.";
  if (ticket && detail.data?.calendar) {
    try { const result = acknowledgementSla(Number(ticket.priority) as 1 | 2 | 3 | 4, new Date(String(ticket.created_at)), ticket.acknowledged_at ? new Date(String(ticket.acknowledged_at)) : new Date(), detail.data.calendar); sla = `Acknowledgement: ${Math.round(result.elapsed || 0)} of ${result.target} working minutes · ${result.state.replaceAll("_", " ")}`; }
    catch { sla = "SLA calculation is unavailable for this calendar or date range."; }
  }
  const next: Record<string, string[]> = { open: ["acknowledged"], acknowledged: ["in_progress"], in_progress: ["resolved"], resolved: ["closed", "in_progress"], closed: [] };
  return <section className="workflow-stack"><LoadState {...detail} />{ticket && <>
    <h3>{text(ticket.title)}</h3><p>{text(ticket.description)}</p><p>Status: {text(ticket.status)}</p>
    <p className="muted">{sla}</p>
    {data.profile.permissions.includes("helpdesk.manage") && <div className="actions">{(next[String(ticket.status)] || []).map(status => <Action key={status} backend={backend} name="update_ticket" args={{ p_id: id, p_version: ticket.version, p_status: status, p_priority: ticket.priority, p_assigned: data.profile.id }} onDone={refresh}>Mark {status.replaceAll("_", " ")}</Action>)}</div>}
    <Records rows={detail.data!.messages} columns={[["actor", "From"], ["body", "Message"], ["at", "Sent"]]} label="Ticket discussion" />
    {ticket.status !== "closed" && <RpcForm backend={backend} profile={data.profile} name="reply_ticket" title="Reply to ticket" initialKey={id} fields={[{ name: "p_body", label: "Reply", type: "textarea", required: true }]} build={v => ({ p_id: id, ...v })} onSaved={refresh} submit="Send reply" />}
    <Timeline events={detail.data!.timeline} />
  </>}</section>;
}
type Milestone = { id: string; title: string; due_on: string | null; completed_at: string | null };
/** The selected project's milestones stay readable at sidebar and mobile widths. */
function ProjectMilestones({ milestones }: { milestones: Milestone[] }) {
  const list = [...milestones].sort((a, b) => String(a.due_on || a.completed_at || '').localeCompare(String(b.due_on || b.completed_at || ''))).slice(-6);
  if (!list.length) return null;
  const next = list.findIndex(m => !m.completed_at);
  return <ol className="milestone-summary" aria-label="Project milestones">
    {list.map((m, i) => <li key={m.id}>
      <span><strong>{m.title}</strong><small>{m.due_on ? dayMonth(m.due_on) : 'No due date'}</small></span>
      <Chip tone={m.completed_at ? 'ok' : i === next ? 'warn' : 'neutral'}>{m.completed_at ? 'Done' : i === next ? 'Next' : 'Planned'}</Chip>
    </li>)}
  </ol>;
}
function Projects(props: Props) {
  const { backend, data } = props, profile = data.profile;
  const [workspace, setWorkspace] = useState(new URLSearchParams(location.search).get('view') === 'clients' ? 'clients' : 'projects');
  // Links such as "All projects →" on a division page open the register on that division.
  const linked = new URLSearchParams(location.search);
  const [division, setDivision] = useState(() => { const d = linked.get("division"); return d === "ENG" || d === "AMG" ? d : ""; });
  const inView = data.projects.filter(p => !division || p.division === division);
  const [selected, setSelected] = useState(() => { const code = linked.get("project"); return inView.find(p => p.code === code)?.code || inView[0]?.code || ""; }), [newProject, setNewProject] = useState(false), [tab, setTab] = useState<"active" | "done">("active");
  const [milestones, setMilestones] = useState<Record<string, Milestone[]>>({});
  const codeList = inView.map(p => p.code).join(",");
  useEffect(() => {
    let current = true;
    void Promise.all(codeList.split(",").filter(Boolean).map(code => backend.rpc("project_detail", { p_code: code })
      .then(r => [code, ((r as { milestones?: Milestone[] }).milestones || [])] as const).catch(() => [code, []] as const)))
      .then(rows => { if (current) setMilestones(Object.fromEntries(rows)); });
    return () => { current = false; };
  }, [backend, codeList]);
  const manage = profile.permissions.includes("projects.manage");
  const health = (p: Snapshot["projects"][number]) => {
    const spent = p.budget_ugx ? p.actual_ugx / p.budget_ugx * 100 : 0;
    return !p.budget_ugx ? { key: "neutral" as const, text: "No budget" } : spent <= p.progress + 5 ? { key: "ok" as const, text: "On track" } : spent <= p.progress + 15 ? { key: "warn" as const, text: "Watch" } : { key: "bad" as const, text: "Over spend" };
  };
  const live = inView.filter(p => p.progress < 100), done = inView.filter(p => p.progress >= 100);
  const shown = tab === "active" ? live : done;
  const budget = live.reduce((n, p) => n + (p.budget_ugx || 0), 0), spent = live.reduce((n, p) => n + (p.actual_ugx || 0), 0);
  const atRisk = live.filter(p => ["warn", "bad"].includes(health(p).key)).length;
  const chosen = data.projects.find(p => p.code === selected);
  return <div className="calm-page">
    {manage && <div className="actions" role="group" aria-label="Project workspace"><button aria-pressed={workspace === 'projects'} onClick={() => { setWorkspace('projects'); history.replaceState({}, '', '/projects'); }}>Project register</button><button aria-pressed={workspace === 'clients'} onClick={() => { setWorkspace('clients'); history.replaceState({}, '', '/projects?view=clients'); }}>Client portfolio</button></div>}
    {workspace === 'clients' && manage ? <ClientPortfolio {...props} /> : <>
    <FigureRow items={[
      { label: "Live projects", value: live.length },
      { label: "Budget", value: budget ? ugxShort(budget).replace(/m$/, "M") : "—" },
      { label: "Spent", value: budget ? `${Math.round(spent / budget * 100)}%` : "—" },
      { label: "At risk", value: atRisk, alert: atRisk > 0 },
    ]} />
    <div className="calm-row">
      <Panel id="projects-register" title="Project register" action={<span className="calm-row">
        {division && <button type="button" className="filter-chip" onClick={() => { setDivision(""); history.replaceState({}, "", "/projects"); }} aria-label={`Showing ${DIVISION_NAME[division]} only. Show every division`}>{DIVISION_NAME[division]} only <span aria-hidden="true">×</span></button>}
        <Segmented label="Project stage" value={tab} options={[["active", "In progress"], ["done", "Completed and rated"]]} onChange={setTab} /></span>}>
        {shown.length ? <div className="calm-table" role="group" aria-label="Projects">
          <div className="calm-tr is-head projects-grid" aria-hidden="true"><span>Project</span><span className="calm-hide-narrow">Progress</span><span className="calm-hide-narrow">Spend</span><span>Health</span></div>
          {shown.map(p => {
            const h = health(p), pct = p.budget_ugx ? Math.min(100, Math.round(p.actual_ugx / p.budget_ugx * 100)) : 0, tone = DIVISION_TONE[p.division] || "neutral";
            return <button key={p.code} type="button" className="calm-tr projects-grid" aria-pressed={selected === p.code} onClick={() => setSelected(p.code)}>
              <span className="calm-name"><strong><span className={`code is-${tone}`}>{p.code}</span> {p.title}</strong><small>{DIVISION_NAME[p.division] || p.division} · <CountryChip country={p.country_code} /></small></span>
              <span className="calm-hide-narrow calm-bar-cell"><span className="record-cell-label">Progress</span><small>{p.progress}%</small><span className={`calm-bar is-${tone}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, p.progress)} aria-label={`${p.code} progress`}><i style={{ width: `${Math.min(100, p.progress)}%` }} /></span></span>
              <span className="calm-hide-narrow calm-bar-cell"><span className="record-cell-label">Spend</span><small>{pct}%</small><span className="calm-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${p.code} budget spent`}><i style={{ width: `${pct}%` }} /></span></span>
              <span><span className="record-cell-label">Health</span><Chip tone={h.key}>{h.text}</Chip></span>
            </button>;
          })}
        </div> : tab === "active" ? <EmptyState {...WORKSPACE_EMPTY_STATES.projects} /> : <p className="calm-empty">No completed projects yet. Complete the agreed milestones and authorised review before closing a project. Its final cost and rating then appear here.</p>}
      </Panel>
      <div className="calm-stack">
        {chosen && <Panel id="projects-glance" title={`${chosen.code} at a glance`} quiet>
          <ProjectMilestones milestones={milestones[chosen.code] || []} />
          <ul className="calm-list">
            <li><span><strong>Budget</strong></span><span className="calm-meta">{chosen.budget_ugx ? ugxShort(chosen.budget_ugx) : "—"}</span></li>
            <li><span><strong>Recorded cost</strong></span><span className="calm-meta">{ugxShort(chosen.actual_ugx || 0)}</span></li>
            <li><span><strong>Budget remaining</strong></span><span className="calm-meta">{chosen.budget_ugx ? ugxShort(chosen.budget_ugx - (chosen.actual_ugx || 0)) : "—"}</span></li>
            <li><span><strong>Health</strong></span><Chip tone={health(chosen).key}>{health(chosen).text}</Chip></li>
          </ul>
        </Panel>}
        {manage && <Panel id="projects-new" title="New project" quiet action={<button type="button" className="calm-link" onClick={() => setNewProject(v => !v)}>{newProject ? "Close" : "Create project"}</button>}>
          {newProject ? <RpcForm backend={backend} profile={profile} name="save_project" title="New project" fields={[
            { name: "p_code", label: "Project code", required: true }, DivisionField(profile), titleField,
            { name: "p_budget", label: "Budget (UGX)", type: "number", min: 0, required: true },
          ]} build={v => ({ ...v, p_budget: Number(v.p_budget), p_actual: 0, p_progress: 0, p_status: "planned", p_version: 0 })} onSaved={() => { setNewProject(false); props.onChanged(); }} />
            : <p className="calm-empty">Start a project with its code, division and budget. Milestones, team and discussion follow.</p>}
        </Panel>}
      </div>
    </div>
    {chosen && <Panel id="projects-detail" title="Project details"><ProjectDetail key={selected} {...props} code={selected} /></Panel>}
    </>}
  </div>;
}
const DIVISION_LABEL: Record<string, string> = { ENG: "Engineering", AMG: "Asset Management", COR: "Company" };
function ProjectCards({ data, selected, onSelect }: { data: Snapshot; selected: string; onSelect: (code: string) => void }) {
  if (!data.projects.length) return <EmptyState {...WORKSPACE_EMPTY_STATES.projects} />;
  return <div className="project-cards" role="list" aria-label="Projects">
    {data.projects.map(p => {
      const spent = p.budget_ugx ? Math.min(100, Math.round(p.actual_ugx / p.budget_ugx * 100)) : 0;
      const health = !p.budget_ugx ? { key: "closed", text: "No budget" } : spent <= p.progress + 5 ? { key: "good", text: "On track" } : spent <= p.progress + 15 ? { key: "fair", text: "Watch" } : { key: "critical", text: "Over spend" };
      return <div role="listitem" key={p.code}>
        <button type="button" className={`project-card x-glass is-${p.division.toLowerCase()}${selected === p.code ? " is-selected" : ""}`} aria-pressed={selected === p.code} onClick={() => onSelect(p.code)}>
          <span className="project-card-top"><span className="project-division">{DIVISION_LABEL[p.division] || p.division}</span><span className={`status ${health.key}`}>{health.text}</span></span>
          <strong className="project-card-title"><span className="code">{p.code}</span> {p.title}</strong>
          <span className="project-bars">
            <span>Progress</span><span className="project-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, p.progress)} aria-label={`${p.code} progress`}><i style={{ width: `${Math.min(100, p.progress)}%` }} /></span><b>{p.progress}%</b>
            <span>Spend</span><span className="project-bar is-spend" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={spent} aria-label={`${p.code} budget spent`}><i style={{ width: `${spent}%` }} /></span><b>{spent}%</b>
          </span>
        </button>
      </div>;
    })}
  </div>;
}
function ProjectDetail({ backend, data, code, onChanged }: Props & { code: string }) {
  const detail = useRpc<{ project: Row; milestones: Row[]; timeline: Row[] }>(backend, "project_detail", { p_code: code });
  const [tab, setTab] = useState("overview");
  const assignment = data.projects.find(project => project.code === code);
  const p = detail.data?.project, manage = data.profile.permissions.includes("projects.manage");
  const amount = (value: unknown) => value == null ? "Not available" : `UGX ${new Intl.NumberFormat("en-UG").format(Number(value))}`;
  const refresh = () => { detail.reload(); onChanged(); };
  return <section className="workflow-stack"><LoadState {...detail} />{p && <>
    <header className="project-heading"><span className="doc-no">{code}</span><h2>{text(p.title)}</h2><span className="status">{text(p.status).replaceAll("_", " ")}</span></header>
    {assignment && <CountryAssignment backend={backend} profileId={data.profile.id} kind="project" id={code} country={assignment.country_code || null} version={assignment.version || 1} canManage={data.country?.can_manage ?? false} disabled={p.status === "closed"} onChanged={refresh} />}
    <dl className="project-facts">
      <div><dt>Progress</dt><dd>{text(p.progress)}%</dd></div>
      <div><dt>Budget</dt><dd>{amount(p.budget_ugx)}</dd></div>
      <div><dt>Recorded cost</dt><dd>{amount(p.actual_ugx)}</dd></div>
      <div><dt>Budget remaining</dt><dd>{amount(p.variance_ugx)}</dd></div>
    </dl>
    {p.health && <p className="muted">Project health: {({ green: "On track", amber: "Needs attention", red: "At risk" } as Record<string, string>)[String(p.health)] || text(p.health)}</p>}
    <WorkbenchTabs level="panel" label="Project sections" value={tab} onChange={setTab} tabs={[
      { value: "overview", label: "Overview", content: <p className="muted">Project details, budget and progress are shown above. Milestones and activity are available in their tabs.</p> },
      { value: "milestones", label: "Milestones", count: detail.data!.milestones.length, content: <Records rows={detail.data!.milestones} columns={[["title", "Milestone"], ["due_on", "Due"], ["completed_at", "Completed"]]} /> },
      { value: "activity", label: "Activity", count: detail.data!.timeline.length, content: <Timeline events={detail.data!.timeline} /> },
    ]} />
    {manage && <details className="workflow-disclosure"><summary>Manage project</summary><div className="workflow-stack">
      {detail.data!.milestones.filter(m => !m.completed_at).map(m => <Action key={String(m.id)} backend={backend} name="save_milestone" args={{ p_project: code, p_id: m.id, p_title: m.title, p_due: m.due_on, p_completed: true, p_published: m.published }} onDone={refresh}>Complete {text(m.title)}</Action>)}
      <RpcForm key={String(p.version)} backend={backend} profile={data.profile} name="save_project" initialKey={`${code}:${p.version}`} title="Project administration" fields={[
        { ...titleField, value: String(p.title) }, { name: "p_budget", label: "Budget (UGX)", type: "number", min: 0, value: String(p.budget_ugx), required: true },
        { name: "p_actual", label: "Recorded actual cost (UGX)", type: "number", min: 0, value: String(p.actual_ugx), required: true },
        { name: "p_progress", label: "Progress (%)", type: "number", min: 0, max: 100, value: String(p.progress), required: true },
        { name: "p_status", label: "Project status", options: options(["planned", "active", "completed", "closed"]), value: String(p.status), required: true },
      ]} build={v => ({ ...v, p_code: code, p_division: p.division, p_version: p.version, p_budget: Number(v.p_budget), p_actual: Number(v.p_actual), p_progress: Number(v.p_progress) })} onSaved={refresh} />
      <RpcForm backend={backend} profile={data.profile} name="save_milestone" initialKey={code} title="Add milestone" fields={[titleField, { name: "p_due", label: "Due date", type: "date" }, { name: "published", label: "External visibility", options: options(["internal", "published"]), required: true }]}
        build={v => ({ p_project: code, p_title: v.p_title, p_due: v.p_due || null, p_published: v.published === "published" })} onSaved={refresh} />
      <RpcForm backend={backend} profile={data.profile} name="assign_project_member" initialKey={code} title="Grant time-limited project membership" fields={[
        { name: "p_person", label: "Person", options: personOptions(data), required: true }, { name: "expiry", label: "Access expires on (UTC)", type: "date", required: true },
      ]} build={v => ({ p_project: code, p_person: v.p_person, p_expires: `${v.expiry}T23:59:59Z` })} onSaved={refresh} />
  </div></details>}{(data.profile.principal === "auditor" || data.profile.permissions.includes("audit.finding.approve")) && <AuditorFindings backend={backend} data={data} code={code} onChanged={onChanged} />}{data.profile.principal !== "auditor" && <ProjectThread backend={backend} data={data} code={code} onChanged={onChanged} />}
    <ProjectDelivery backend={backend} data={data} project={code} onChanged={onChanged} />
  </>}</section>;
}
function AuditorFindings({ backend, data, code }: Props & { code: string }) {
  const list = useRpc<Row[]>(backend, "audit_finding_page", { p_project: code });
  return <section className="workflow-stack"><h3>Auditor findings</h3><LoadState {...list} />
    <Records state={list} rows={list.data || []} columns={[["initials", "Seat badge"], ["seat_holder", "Seat holder"], ["title", "Finding"], ["body", "Detail"], ["approval_status", "Review"]]} />
    {data.profile.principal === "auditor" && <RpcForm backend={backend} profile={data.profile} name="submit_audit_finding" initialKey={code} title="Submit an audit finding" fields={[titleField, { name: "p_body", label: "Finding detail", type: "textarea", required: true }]}
      build={v => ({ ...v, p_project: code })} onSaved={list.reload} submit="Submit for review" />}
  </section>;
}
function People(props: Props) {
  const { data } = props, profile = data.profile, manage = profile.permissions.includes("hr.manage");
  const [person, setPerson] = useState(() => manage ? new URLSearchParams(location.search).get("person") || "" : profile.id);
  if (!manage) return <div className="calm-page"><PersonRecord {...props} person={profile.id} /></div>;
  return <PeopleOverview {...props} selected={person} onSelect={setPerson} />;
}
const PRINCIPAL_LABEL: Record<string, string> = { staff: "Staff", client: "Client", contractor: "Contractor", auditor: "Auditor", it_admin: "IT Administrator" };
function PeopleOverview(props: Props & { selected: string; onSelect: (id: string) => void }) {
  const { backend, data, selected, onSelect } = props, profile = data.profile;
  const [search, setSearch] = useState(""), [records, setRecords] = useState<"" | "registers" | "checklists">("");
  const mine = useRpc<{ leave_calendar: Row[] }>(backend, "people_workspace", { p_person: profile.id });
  const timesheets = useRpc<Row[]>(backend, "timesheet_page");
  const certificates = useRpc<Row[]>(backend, "register_page", { p_module: "certifications", p_search: "", p_offset: 0 });
  const appraisals = useRpc<Row[]>(backend, "register_page", { p_module: "appraisals", p_search: "", p_offset: 0 });
  const recruitment = useRpc<Row[]>(backend, "register_page", { p_module: "recruitment", p_search: "", p_offset: 0 });
  const checklists = useRpc<{ runs: (Row & { items: Row[] })[] }>(backend, "checklist_workspace");
  const today = new Date(new Date().toDateString()).getTime(), day = 86400000;
  const covers = (row: Row, from: number, to: number) => { const s = new Date(`${row.starts}T00:00:00`).getTime(), e = new Date(`${row.ends}T00:00:00`).getTime(); return s <= to && e >= from; };
  const leave = (mine.data?.leave_calendar || []).filter(r => r.status !== "rejected" && r.status !== "cancelled");
  const awayToday = leave.filter(r => covers(r, today, today));
  const thisWeek = leave.filter(r => covers(r, today, today + 6 * day));
  const expiring = (certificates.data || []).filter(c => { const d = daysFromToday(c.expires_on); return d !== null && d <= 60; });
  const appraisalsDue = (appraisals.data || []).filter(a => { const d = daysFromToday(a.expires_on); return d !== null && d <= 90; });
  const pendingTimesheets = (timesheets.data || []).filter(t => t.approval_status === "pending");
  const pendingLeave = data.requests.filter(r => r.kind === "leave" && r.status === "pending");
  const openRuns = (checklists.data?.runs || []).filter(r => r.status === "open");
  const people = data.people.filter(p => p.full_name.toLowerCase().includes(search.trim().toLowerCase()));
  const chosen = data.people.find(p => p.id === selected);
  const expiryChip = (value: unknown) => { const d = daysFromToday(value); return d === null ? <Chip>No expiry</Chip> : d < 0 ? <Chip tone="bad">Expired</Chip> : d <= 60 ? <Chip tone="warn">{d} days</Chip> : <Chip tone="ok">Valid</Chip>; };
  return <div className="calm-page">
    <FigureRow items={[
      { label: "Active people", value: data.people.filter(p => p.status === "active").length },
      { label: "Away today", value: mine.error ? "—" : awayToday.length },
      { label: "Certificates expiring", value: certificates.error ? "—" : expiring.length, alert: expiring.length > 0 },
      { label: "Appraisals due", value: appraisals.error ? "—" : appraisalsDue.length },
    ]} />
    <div className="calm-row">
      <Panel id="people-directory" title="Directory" action={<label className="calm-search">Search<input type="search" value={search} maxLength={100} onChange={e => setSearch(e.target.value)} placeholder="Name" /></label>}>
        <div className="calm-table" role="group" aria-label="People">
          <div className="calm-tr is-head people-grid" aria-hidden="true"><span>Person</span><span>Role</span><span>Status</span></div>
          {people.map(p => <button key={p.id} type="button" className="calm-tr people-grid" aria-pressed={selected === p.id} onClick={() => onSelect(selected === p.id ? "" : p.id)}>
            <span className="calm-name"><strong>{p.full_name}</strong>{p.id === profile.id && <small>You</small>}<small><CountryChip country={p.country_code} /></small></span>
            <span className="calm-muted"><span className="record-cell-label">Role</span>{PRINCIPAL_LABEL[p.principal] || p.principal}</span>
            <span><span className="record-cell-label">Status</span><Chip tone={p.status === "active" ? "ok" : p.status === "suspended" ? "warn" : "neutral"}>{label(p.status)}</Chip></span>
          </button>)}
          {!people.length && <p className="calm-empty">No one matches that name.</p>}
        </div>
        <p className="calm-empty">Open a person to see their contract, leave, attendance and timesheets in one place.</p>
      </Panel>
      <div className="calm-stack">
        <Panel id="people-week" title="This week">
          {mine.error ? <p className="calm-empty">The leave calendar is not available to your profile.</p>
            : thisWeek.length ? <ul className="calm-list">{thisWeek.map((r, i) => <li key={String(r.id || i)}><span><strong>{text(r.title)}</strong><small>{label(String(r.status || ""))}</small></span><span className="calm-meta">{dayMonth(String(r.starts))} – {dayMonth(String(r.ends))}</span></li>)}</ul>
            : !mine.loading && <p className="calm-empty">No one is away this week.</p>}
        </Panel>
        <Panel id="people-waiting" title="Waiting on HR" quiet>
          <ul className="calm-list">
            <li><span><strong>Timesheets to approve</strong></span><span className="calm-meta">{timesheets.error ? "—" : pendingTimesheets.length}</span></li>
            <li><span><strong>Leave requests</strong></span><span className="calm-meta">{pendingLeave.length}</span></li>
          </ul>
        </Panel>
      </div>
    </div>
    {chosen && <Panel id="people-record" title={chosen.full_name} action={<button type="button" className="calm-link" onClick={() => onSelect("")}>Close</button>}>
      <CountryAssignment backend={backend} profileId={profile.id} kind="person" id={chosen.id} country={chosen.country_code || null} version={chosen.country_version || 1} canManage={data.country?.can_manage ?? false} onChanged={props.onChanged} />
      <PersonRecord {...props} person={chosen.id} embedded />
    </Panel>}
    <div className="calm-trio">
      <Panel id="people-checklists" title="Onboarding and offboarding" quiet action={<button type="button" className="calm-link" onClick={() => setRecords("checklists")}>All checklists →</button>}>
        {checklists.error ? <p className="calm-empty">Checklists are not available to your profile.</p>
          : openRuns.length ? <ul className="calm-list">{openRuns.slice(0, 4).map(r => <li key={String(r.id)}><span><strong>{text(r.subject)}</strong><small>{text(r.title)}{r.due_on ? ` · due ${dayMonth(String(r.due_on))}` : ""}</small></span><span className="calm-meta">{r.items.filter(i => i.done).length} of {r.items.length}</span></li>)}</ul>
          : !checklists.loading && <p className="calm-empty">No open checklists.</p>}
      </Panel>
      <Panel id="people-certificates" title="Training and certifications" quiet action={<button type="button" className="calm-link" onClick={() => setRecords("registers")}>All certificates →</button>}>
        {certificates.error ? <p className="calm-empty">The certifications register is not available to your profile.</p>
          : certificates.data?.length ? <ul className="calm-list">{[...certificates.data].sort((a, b) => String(a.expires_on || "9999").localeCompare(String(b.expires_on || "9999"))).slice(0, 4).map(c => <li key={String(c.id)}><span><strong>{text(c.title)}</strong>{c.expires_on ? <small>Expires {dayMonth(String(c.expires_on))}</small> : null}</span>{expiryChip(c.expires_on)}</li>)}</ul>
          : !certificates.loading && <p className="calm-empty">No certificates recorded yet. Use the training and registration catalogues in Documents to identify required evidence, then record the issuer, scope and expiry in the register for review.</p>}
      </Panel>
      <Panel id="people-recruitment" title="Recruitment" quiet action={<button type="button" className="calm-link" onClick={() => setRecords("registers")}>All roles →</button>}>
        {recruitment.error ? <p className="calm-empty">Recruitment is not available to your profile.</p>
          : recruitment.data?.length ? <ul className="calm-list">{recruitment.data.slice(0, 4).map(r => <li key={String(r.id)}><span><strong>{text(r.title)}</strong></span><Chip>{label(String(r.status))}</Chip></li>)}</ul>
          : !recruitment.loading && <p className="calm-empty">No open roles.</p>}
      </Panel>
    </div>
    <Panel id="people-records" title="Records and checklists" quiet action={<Segmented label="Records" value={records} options={[["registers", "Registers"], ["checklists", "Checklists"]]} onChange={v => setRecords(records === v ? "" : v)} />}>
      {records === "registers" ? <Registers {...props} /> : records === "checklists" ? <Checklists {...props} />
        : <p className="calm-empty">Contracts, appraisals, benefits, equipment issued, certifications and recruitment are kept as registers. Onboarding, offboarding and staff audits run as checklists.</p>}
    </Panel>
  </div>;
}
function PersonRecord({ backend, data, person, embedded = false }: Props & { person: string; embedded?: boolean }) {
  const profile = data.profile, manage = profile.permissions.includes("hr.manage");
  const workspace = useRpc<{ person: Row; contracts: Row[]; balances: Row[]; leave_history: Row[]; attendance: Row[]; leave_calendar: Row[] }>(backend, "people_workspace", { p_person: person });
  const w = workspace.data;
  const body = <>
    <LoadState {...workspace} />
    <p className="muted">Personal employment history covers all regions.</p>
    {w && <div className="calm-row is-even">
      <Panel id={`person-contracts-${person}`} title="Contracts" quiet><Records state={workspace} rows={w.contracts} columns={[["title", "Contract"], ["starts", "Effective from"], ["ends", "Effective to"]]} /></Panel>
      <Panel id={`person-leave-${person}`} title="Leave" quiet>
        <Records state={workspace} rows={w.balances} columns={[["kind", "Leave type"], ["units", "Recorded units"]]} label="Recorded leave balance" />
        <Records state={workspace} rows={w.leave_calendar} columns={[["title", "Request"], ["starts", "From"], ["ends", "To"], ["status", "Status"]]} label="Leave calendar" />
        <Records state={workspace} rows={w.leave_history} columns={[["kind", "Type"], ["units", "Adjustment"], ["reason", "Reason"]]} label="Leave history" />
      </Panel>
      <Panel id={`person-attendance-${person}`} title="Attendance" quiet>
        <Records state={workspace} rows={w.attendance} columns={[["kind", "Event"], ["at", "Recorded at"]]} />
        {person === profile.id && profile.principal === "staff" && <div className="actions">{["login", "logout"].map(kind => <Action key={kind} backend={backend} name="capture_attendance" args={{ p_client: crypto.randomUUID(), p_event: kind }} onDone={workspace.reload}>Record {kind}</Action>)}</div>}
      </Panel>
      {profile.principal === "staff" && person === profile.id && <Panel id={`person-time-${person}`} title="Timesheets" quiet><Timesheets backend={backend} data={data} onChanged={workspace.reload} /></Panel>}
    </div>}
    {manage && <details className="workflow-disclosure"><summary>Manage employment and leave</summary><div className="workflow-stack">
      <RpcForm key={`contract:${person}`} backend={backend} profile={profile} name="add_contract" title="Add effective-dated contract" initialKey={person} fields={[DivisionField(profile), titleField, { name: "p_starts", label: "Start date", type: "date", required: true }, { name: "p_ends", label: "End date", type: "date" }]}
        build={v => ({ ...v, p_person: person, p_ends: v.p_ends || null })} onSaved={workspace.reload} />
      <RpcForm key={`leave:${person}`} backend={backend} profile={profile} name="adjust_leave" title="Record authorised leave adjustment" initialKey={person} fields={[DivisionField(profile), { name: "p_kind", label: "Leave type", required: true }, { name: "p_units", label: "Signed units", type: "number", step: "0.01", required: true }, { name: "p_reason", label: "Authority and reason", type: "textarea", required: true }]}
        build={v => ({ ...v, p_person: person, p_units: Number(v.p_units) })} onSaved={workspace.reload} />
      {person !== profile.id && <RpcForm key={`status:${person}`} backend={backend} profile={profile} name="change_person_status" title="Employee status" initialKey={person} fields={[{ name: "p_status", label: "New status", options: options(["active", "suspended", "offboarded"]), required: true }, { name: "p_reason", label: "Reason", type: "textarea", required: true }]}
        build={v => ({ ...v, p_person: person })} onSaved={workspace.reload} />}
    </div></details>}
  </>;
  if (embedded) return <div className="calm-page">{body}</div>;
  return <>
    <FigureRow items={[
      { label: "Contracts", value: w ? w.contracts.length : "—" },
      { label: "Leave entries", value: w ? w.leave_calendar.length : "—" },
      { label: "Attendance events", value: w ? w.attendance.length : "—" },
    ]} />
    {body}
  </>;
}
function Timesheets({ backend, data }: Props) {
  const list = useRpc<Row[]>(backend, "timesheet_page");
  return <section className="workflow-stack"><h3>Timesheets</h3><LoadState {...list} />
    <Records state={list} rows={list.data || []} columns={[["starts", "From"], ["ends", "To"], ["status", "Status"], ["approval_status", "Approval"]]} />
    {list.data?.filter(r => r.status === "draft" && r.person_id === data.profile.id).map(r => <Action key={String(r.id)} backend={backend} name="submit_timesheet" args={{ p_id: r.id }} onDone={list.reload}>Submit timesheet {text(r.starts)}</Action>)}
    <RpcForm backend={backend} profile={data.profile} name="save_timesheet" title="Record a timesheet" fields={[DivisionField(data.profile), { name: "p_starts", label: "Period starts", type: "date", required: true }, { name: "p_ends", label: "Period ends", type: "date", required: true }, { name: "lines", label: "Work lines — CSV: date,hours,description,project (without a header)", type: "textarea", required: true }]}
      build={v => ({ p_division: v.p_division, p_starts: v.p_starts, p_ends: v.p_ends, p_lines: parseCsv(v.lines, 100).map(r => { if (r.length !== 4 || !/^\d+(\.\d{1,2})?$/.test(r[1])) throw Error("Use date, numeric hours, description and project code (or an empty final column)."); return { date: r[0], hours: Number(r[1]), description: r[2], project: r[3] || null }; }) })} onSaved={list.reload} />
  </section>;
}
function ProjectThread({ backend, data, code }: Props & { code: string }) {
  const [offset, setOffset] = useState(0);
  const list = useRpc<Row[]>(backend, "project_thread", { p_project: code, p_offset: offset });
  return <section className="workflow-stack"><h3>Project discussion</h3><LoadState {...list} />
    <p className="notice">Shared discussion: messages are visible to authorised project participants, including clients and contractors. Use internal project updates for staff-only notes.</p>
    <Records state={list} rows={list.data || []} columns={[["author", "From"], ["body", "Message"], ["created_at", "Time"]]} />
    <div className="actions"><button disabled={!offset} onClick={() => setOffset(n => n - 50)}>Newer messages</button><button disabled={(list.data?.length || 0) < 50} onClick={() => setOffset(n => n + 50)}>Older messages</button></div>
    {data.profile.principal !== "auditor" && <RpcForm backend={backend} profile={data.profile} name="post_project_message" title="Message the project" initialKey={code} fields={[{ name: "p_body", label: "Project message", type: "textarea", required: true }]}
      build={v => ({ ...v, p_project: code })} onSaved={list.reload} submit="Post message" />}
  </section>;
}
const assetFields = (record: Row = {}): Field[] => [
  ["tag", "Asset tag"], ["serial", "Serial number"], ["location", "Location"], ["category", "Category"], ["condition", "Condition"],
].map(([key, label]) => ({ name: `asset_${key}`, label, value: String(record[key] || "") }));
const assetDetails = (values: Record<string, string>): Row => Object.fromEntries(
  ["tag", "serial", "location", "category", "condition"].map(key => [key, (values[`asset_${key}`] || "").trim()]),
);
export function Registers(props: Props & { fixedModule?: string }) {
  const profile = props.data.profile;
  const allowed = [
    ...(profile.permissions.includes("registers.manage") ? ["assets", "certifications", "portfolio"] : []),
    ...(profile.permissions.includes("suppliers.manage") ? ["suppliers"] : []),
    ...(profile.permissions.includes("hr.manage") ? ["contracts", "benefits", "recruitment", "appraisals"] : []),
  ];
  const modules = props.fixedModule ? allowed.filter(module => module === props.fixedModule) : allowed;
  if (!modules.length) return <p>{props.fixedModule ? "This register is not assigned to your profile." : "No registers are assigned to your profile."}</p>;
  return <RegisterList key={`${profile.id}:${props.fixedModule || "all"}`} {...props} modules={modules} />;
}
function RegisterList({ backend, data, modules, fixedModule }: Props & { modules: string[]; fixedModule?: string }) {
  const profile = data.profile;
  const [module, setModule] = useState(modules[0] || ""), [search, setSearch] = useState(""), [offset, setOffset] = useState(0), [selected, setSelected] = useState<Row | null>(null);
  const list = useRpc<Row[]>(backend, "register_page", { p_module: module, p_search: search, p_offset: offset });
  const rows = (list.data || []).map(row => ({ ...row, ...(module === "assets" ? { tag: (row.data as Row)?.tag, location: (row.data as Row)?.location, condition: (row.data as Row)?.condition } : {}) }));
  return <div className="workflow-stack"><div className="form-grid">{!fixedModule && <label>Register<select value={module} onChange={e => { setModule(e.target.value); setSelected(null); setOffset(0); }}>{options(modules).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>}
    <label>Search register<input value={search} onChange={e => { setSearch(e.target.value); setOffset(0); }} /></label></div>
    <LoadState {...list} /><Records state={list} rows={rows} empty={search || offset ? undefined : WORKSPACE_EMPTY_STATES[module]} columns={module === "assets" ? [["title", "Asset"], ["country_code", "Region"], ["tag", "Tag"], ["location", "Location"], ["condition", "Condition"], ["status", "Status"], ["expires_on", "Expiry"]] : [["title", "Record"], ["country_code", "Region"], ["status", "Status"], ["expires_on", "Expiry"]]} onSelect={setSelected} />
    <div className="actions"><button disabled={!offset} onClick={() => setOffset(n => n - 50)}>Previous records</button><button disabled={(list.data?.length || 0) < 50} onClick={() => setOffset(n => n + 50)}>Next records</button></div>
    <RpcForm key={module} backend={backend} profile={profile} name="create_record" title={`Add ${module} record`} initialKey={module} fields={[DivisionField(profile), titleField, descriptionField, ...(module === "assets" ? assetFields() : []), { name: "p_expires", label: "Expiry date", type: "date" }]}
      build={v => ({ p_module: module, p_division: v.p_division, p_title: v.p_title, p_data: { description: v.p_description, ...(module === "assets" ? assetDetails(v) : {}) }, p_expires: v.p_expires || null })} onSaved={list.reload} />
    {selected && <RecordDetail key={`${selected.id}:${selected.version}`} backend={backend} data={data} row={selected} onChanged={() => { setSelected(null); list.reload(); }} />}
  </div>;
}
function RecordDetail({ backend, data, row, onChanged }: Props & { row: Row }) {
  const detail = useRpc<{ record: Row; timeline: Row[]; custody?: Row[] }>(backend, "record_detail", { p_id: row.id });
  return <section className="workflow-stack"><LoadState {...detail} />
    <CountryAssignment backend={backend} profileId={data.profile.id} kind="record" id={String(row.id)} country={isCountryCode(row.country_code) ? row.country_code : null} version={Number(row.version)} canManage={data.country?.can_manage ?? false} onChanged={onChanged} />
    <RpcForm backend={backend} profile={data.profile} name="update_record" title="Update record" initialKey={`${row.id}:${row.version}`} fields={[
      { ...titleField, value: String(row.title) }, { ...descriptionField, value: String((row.data as Row)?.description || "") }, ...(row.module === "assets" ? assetFields(row.data as Row) : []), { name: "p_status", label: "Record status", value: String(row.status), options: options(["active", "inactive"]), required: true }, { name: "p_expires", label: "Expiry date", type: "date", value: String(row.expires_on || "") },
    ]} build={v => ({ p_id: row.id, p_version: row.version, p_title: v.p_title, p_data: { ...(row.data as Row), description: v.p_description, ...(row.module === "assets" ? assetDetails(v) : {}) }, p_status: v.p_status, p_expires: v.p_expires || null, p_owner: row.owner_id })} onSaved={onChanged} />
    {row.module === "assets" && <RpcForm backend={backend} profile={data.profile} name="assign_asset" title="Assign custody" initialKey={String(row.id)} fields={[{ name: "p_person", label: "Custodian", options: personOptions(data), required: true }]} build={v => ({ ...v, p_asset: row.id })} onSaved={detail.reload} />}
    {!!detail.data?.custody?.length && <><Records rows={detail.data.custody} columns={[["person_id", "Custodian"], ["assigned_at", "Assigned"], ["returned_at", "Returned"]]} />{detail.data.custody.filter(c => !c.returned_at).map(c => <Action key={String(c.id)} backend={backend} name="return_asset" args={{ p_id: c.id, p_note: "Return confirmed by the register manager" }} onDone={detail.reload}>Confirm return of assignment {String(c.id).slice(0, 8)}</Action>)}</>}
    {detail.data && <Timeline events={detail.data.timeline} />}
    {['assets','portfolio'].includes(String(row.module)) && <DeliveryWork backend={backend} data={data} asset={String(row.id)} kind="maintenance" onChanged={onChanged} />}
  </section>;
}
export function Checklists(props: Props & { kind?: "project" | "asset" }) {
  return <ChecklistWorkspace key={`${props.data.profile.id}:${props.kind || "all"}`} {...props} />;
}
function ChecklistWorkspace({ backend, data, kind }: Props & { kind?: "project" | "asset" }) {
  const profile = data.profile, manage = profile.permissions.includes("checklists.manage");
  const sourceKey = `xelra-checklist-starter:${profile.id}:${kind || "all"}`;
  const [referenceId, setReferenceId] = useState(() => { try { return sessionStorage.getItem(sourceKey) || ""; } catch { return ""; } });
  const reference = CHECKLIST_REFERENCES.find(item => item.id === referenceId && (!kind || item.kind === kind));
  const seed = reference ? checklistDraft(reference) : null;
  const templateKey = `${kind || "all"}${reference ? `:reference:${reference.id}` : ""}`;
  const workspace = useRpc<{ templates: Row[]; runs: (Row & { items: Row[] })[] }>(backend, "checklist_workspace");
  const templates = (workspace.data?.templates || []).filter(template => !kind || template.kind === kind);
  const templateIds = new Set(templates.map(template => String(template.id)));
  const knownTemplateIds = new Set((workspace.data?.templates || []).map(template => String(template.id)));
  const runs = (workspace.data?.runs || []).filter(run => !kind || templateIds.has(String(run.template_id)));
  const unclassified = kind ? (workspace.data?.runs || []).filter(run => run.owner_id === profile.id && !knownTemplateIds.has(String(run.template_id))) : [];
  const runCard = (run: Row & { items: Row[] }) => <section className="form-panel" key={String(run.id)}><h3>{text(run.title)} · {text(run.subject)}</h3><p>{text(run.status)} · Due {text(run.due_on)}</p>
    <ol>{run.items.map((item, i) => <li key={i}>{item.done ? "✓" : "○"} {text(item.title)} {run.status === "open" && <Action backend={backend} name="check_checklist_item" args={{ p_id: run.id, p_version: run.version, p_index: i, p_done: !item.done }} onDone={workspace.reload}>{item.done ? "Reopen task" : "Complete task"}</Action>}</li>)}</ol>
    {run.status === "open" && <Action backend={backend} name="complete_checklist" args={{ p_id: run.id, p_version: run.version }} onDone={workspace.reload}>Complete checklist</Action>}
  </section>;
  return <div className="workflow-stack"><LoadState {...workspace} />
    {runs.map(runCard)}
    {!!unclassified.length && <section className="workflow-stack"><h3>Other assigned checklists — category unavailable</h3><p className="muted">These runs are assigned to you. Their template categories are not available in this view.</p>{unclassified.map(runCard)}</section>}
    {!workspace.loading && !workspace.error && !runs.length && !unclassified.length && <EmptyState title={kind ? `No ${kind} checklist runs are available in this view.` : "No checklist runs are assigned to you."} body={manage ? "Start with a reviewed procedure, save a template, then assign an owner, subject and due date." : "An authorised manager assigns your checklist; complete each task with the required evidence before requesting closure."} starter={kind === "asset" ? "Asset condition survey, preventive maintenance or calibration control." : kind === "project" ? "Site inspection, variation review or handover and practical completion." : "Onboarding, staff compliance, quality and audit procedures in the reference library."} lifecycle={["Review template", "Assign run", "Complete tasks", "Verify closure"]} />}
    {manage && <>
      <Suspense fallback={<p role="status">Loading checklist starters…</p>}><ChecklistReferencePicker kind={kind} selectedId={reference?.id || ""} onSelect={id => {
        setReferenceId(id); try { sessionStorage.setItem(sourceKey, id); } catch { /* Existing form persistence reports draft storage failures. */ }
      }} /></Suspense>
      <RpcForm key={`template:${templateKey}`} initialKey={reference ? templateKey : kind || ""} backend={backend} profile={profile} name="create_checklist_template" title="Create checklist template" fields={[DivisionField(profile), { ...titleField, value: seed?.p_title }, { name: "p_kind", label: "Workflow", value: seed?.p_kind, options: options(kind ? [kind] : ["onboarding", "offboarding", "staff-audit", "site-incident", "quality", "appraisal", "project", "asset"]), required: true }, { name: "tasks", label: "Tasks — one per line", type: "textarea", value: seed?.tasks, required: true }]}
        build={v => ({ p_division: v.p_division, p_title: v.p_title, p_kind: kind || v.p_kind, p_items: v.tasks.split(/\r?\n/).map(s => s.trim()).filter(Boolean) })} onSaved={workspace.reload} />
      {!!templates.length && <RpcForm key={`${kind || "all"}:${templates.map(t => t.id).join()}`} initialKey={kind || ""} backend={backend} profile={profile} name="start_checklist" title="Start checklist run" fields={[
        { name: "p_template", label: "Template", options: templates.map(t => ({ value: String(t.id), label: String(t.title) })), required: true },
        { name: "p_owner", label: "Owner", options: personOptions(data), required: true }, { name: "p_subject", label: "Person, project or asset reference", required: true }, { name: "p_due", label: "Due date", type: "date" },
      ]} onSaved={workspace.reload} />}
    </>}
  </div>;
}
export function NotificationHistory({ backend }: { backend: Backend }) {
  const list = useRpc<Row[]>(backend, "notification_page");
  return <details className="workflow-notifications"><summary>Notification history</summary><LoadState {...list} />
    {list.data?.map(row => <div className="section-heading" key={String(row.id)}><span>{text(row.event).replaceAll(".", " ")} · {row.read_at ? "Read" : "Unread"}{row.failed_at ? " · Delivery failed" : ""}</span>
      <Action backend={backend} name="read_notification" args={{ p_id: row.id }} onDone={list.reload}>Mark read</Action></div>)}
    {!list.loading && !list.error && !list.data?.length && <p>No notifications yet. Updates about your work will appear here.</p>}
  </details>;
}
const sentence = (value: unknown) => text(value).replaceAll(/[._]/g, " ").replace(/^./, c => c.toUpperCase());
/** "2 hours ago", "13 days ago": how long since something happened. */
const ago = (iso: string) => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (!Number.isFinite(minutes)) return "";
  if (minutes < 60) return minutes <= 1 ? "Just now" : `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};
export function NotificationsCard({ backend, embedded = false, heading = false, emptyText = "You are all caught up.", limit = 5 }: {
  backend: Backend; embedded?: boolean; heading?: boolean; emptyText?: string; limit?: number;
}) {
  const list = useRpc<Row[]>(backend, "notification_page");
  const rows = (list.data || []).slice(0, limit);
  const Wrap = embedded ? "div" : "section";
  return <Wrap className={embedded ? "home-activity-group" : "home-card x-glass"} aria-labelledby={embedded ? undefined : "home-notifications"}>
    {embedded ? heading && rows.length > 0 && <h3 className="home-subhead">Notifications</h3>
      : <header className="home-card-head"><h2 id="home-notifications">Notifications</h2></header>}
    <LoadState {...list} />
    {rows.length ? <ul className="home-list">{rows.map(row => <li key={String(row.id)}>
      <span className={`home-dot${row.read_at ? "" : " is-unread"}`} aria-hidden="true" />
      <div className="home-list-main"><strong>{sentence(row.event)}</strong><small>{row.read_at ? "Read" : "Unread"}{row.failed_at ? " · Delivery failed" : ""}</small></div>
      {typeof row.link === 'string' && <WorkspaceLink href={row.link}>Open record</WorkspaceLink>}
      {row.created_at ? <small className="home-when">{ago(String(row.created_at))}</small> : null}
      {!row.read_at && <Action backend={backend} name="read_notification" args={{ p_id: row.id }} onDone={list.reload}>Mark read</Action>}
    </li>)}</ul> : !list.loading && !list.error && <p className="home-empty">{emptyText}</p>}
    {!embedded && <ActivityFeed backend={backend} />}
  </Wrap>;
}
export function CompanyOverview({ backend }: { backend: Backend }) {
  const summary = useRpc<{ projects: Row[]; headcount: Row[]; pending_on_me: number; my_open_checklists: number; cash_state: string }>(backend, "dashboard");
  const d = summary.data;
  const health: Record<string, number> = {};
  for (const project of d?.projects || []) { const key = text(project.health) || "unknown"; health[key] = (health[key] || 0) + 1; }
  const people = (d?.headcount || []).reduce((n, row) => n + Number(row.people || 0), 0);
  const cashUnset = !d?.cash_state || /not configured|no opening/i.test(d.cash_state);
  return <section className="home-card home-pulse x-glass" aria-labelledby="home-company">
    <header className="home-card-head"><h2 id="home-company">Company pulse</h2></header>
    <LoadState {...summary} />
    {d && <dl className="pulse-list">
      <div><dt>Project health</dt><dd>{Object.keys(health).length ? Object.entries(health).map(([key, count]) =>
        <span key={key} className={`pulse-health is-${key}`}><i aria-hidden="true" />{sentence(key)} · {count} project{count === 1 ? "" : "s"}</span>) : "No projects yet"}</dd></div>
      <div><dt>Active people</dt><dd>{people}</dd></div>
      <div><dt>Open checklists</dt><dd>{d.my_open_checklists}</dd></div>
      <div><dt>Cash position</dt><dd className={cashUnset ? "is-muted" : undefined} title={cashUnset ? sentence(d.cash_state || "") : undefined}>{cashUnset ? "Not set up yet" : sentence(d.cash_state)}</dd></div>
    </dl>}
  </section>;
}
/** Project health by colour; the words stay for screen readers and the tooltip. */
const HEALTH_ORDER: [string, string][] = [["green", "on track"], ["amber", "need attention"], ["red", "at risk"]];
/** The Central Director's morning board: cash position, project health, approvals waiting, headcount (Master Plan section 6). */
export function MorningBoard({ backend, pending, oldestDays, onOpenFinance, showFinance = false, showPeople = false }: {
  backend: Backend; pending: number; oldestDays: number | null; onOpenFinance: () => void; showFinance?: boolean; showPeople?: boolean;
}) {
  const summary = useRpc<{ projects: Row[]; headcount: Row[]; cash_state: string }>(backend, "dashboard");
  const d = summary.data;
  const health: Record<string, number> = {};
  for (const project of d?.projects || []) { const key = text(project.health) || "unknown"; health[key] = (health[key] || 0) + 1; }
  const people = (d?.headcount || []).reduce((n, row) => n + Number(row.people || 0), 0);
  const cashUnset = !d?.cash_state || /not configured|no opening/i.test(d.cash_state);
  return <section className="morning-board" aria-label="Morning board">
    {showFinance && <div className="morning-tile"><p>Cash position</p>
      {d ? cashUnset ? <><strong className="visually-hidden">Not set up yet</strong>
          <span className="morning-example" title="Example line until Finance is set up">
            <svg viewBox="0 0 228 30" aria-hidden="true" focusable="false"><polyline points="1,22 46,19 91,20 137,15 182,16 227,10" /></svg>
          </span>
          <button type="button" className="link-button morning-link" onClick={onOpenFinance}>Add opening balance →</button></>
        : <strong className="is-text">{sentence(d.cash_state)}</strong> : <strong className="is-muted">{summary.error ? "Unavailable" : "…"}</strong>}
    </div>}
    <div className="morning-tile"><p>Project health</p>
      {d ? <strong className="health-dots" title={HEALTH_ORDER.map(([key, word]) => `${health[key] || 0} ${word}`).join(" · ")}>
          {HEALTH_ORDER.some(([key]) => health[key]) ? HEALTH_ORDER.filter(([key]) => health[key]).map(([key, word]) =>
            <span key={key} className={`health-dot tone-${key}`}><i aria-hidden="true" /><CountUp value={health[key]} /><span className="visually-hidden"> {word}</span></span>)
            : <span>0<span className="visually-hidden"> projects</span></span>}
        </strong>
        : <strong className="is-muted">{summary.error ? "Unavailable" : "…"}</strong>}
    </div>
    <div className={`morning-tile${pending ? " is-alert" : ""}`}><p>Approvals waiting</p>
      <strong><CountUp value={pending} /></strong>
    </div>
    {showPeople && <div className="morning-tile"><p>Active people</p>
      {d ? <><strong><CountUp value={people} /></strong></> : <strong className="is-muted">{summary.error ? "Unavailable" : "…"}</strong>}
    </div>}
  </section>;
}
/** What the Central Director should look at today: stuck requests, certificates about to expire, hosting meters. */
export function NeedsAttention({ backend, onOpenRequests, onOpenRegisters }: { backend: Backend; onOpenRequests: () => void; onOpenRegisters: () => void }) {
  const attention = useRpc<{ orphaned_count: number }>(backend, "approval_attention");
  const certificates = useRpc<Row[]>(backend, "register_page", { p_module: "certifications", p_search: "", p_offset: 0 });
  const health = useRpc<{ meters: { kind: string; ratio: number; warning: boolean; critical: boolean; stale: boolean }[] }>(backend, "health");
  const soon = Date.now() + 14 * 86400000;
  const expiring = (certificates.data || []).filter(c => c.expires_on && new Date(String(c.expires_on)).getTime() <= soon).length;
  const stuck = attention.data?.orphaned_count || 0;
  const meter = [...(health.data?.meters || [])].sort((a, b) => b.ratio - a.ratio)[0];
  return <section className="home-card needs-attention x-glass" aria-labelledby="home-attention">
    <header className="home-card-head"><h2 id="home-attention">Needs attention</h2></header>
    <ul className="attention-list">
      <li className={attention.error ? "is-muted" : stuck ? "is-warn" : "is-ok"}><i aria-hidden="true" />
        <span>{attention.error ? "Approval routing is not available to your profile" : stuck ? `${stuck} request${stuck === 1 ? " has" : "s have"} no eligible approver` : "Every request has an approver"}</span>
        {stuck > 0 && <button type="button" className="link-button" onClick={onOpenRequests}>Fix →</button>}
      </li>
      <li className={certificates.error ? "is-muted" : expiring ? "is-warn" : "is-ok"}><i aria-hidden="true" />
        <span>Certificates expiring within 14 days</span>
        {expiring > 0 ? <button type="button" className="link-button" onClick={onOpenRegisters}>{expiring} · View</button> : <small>{certificates.error ? "Not available" : "None"}</small>}
      </li>
      <li className={!meter ? "is-muted" : meter.critical ? "is-alert" : meter.warning || meter.stale ? "is-warn" : "is-ok"}><i aria-hidden="true" />
        <span>Free hosting plan{meter ? `: ${meter.kind.replaceAll("_", " ")}` : ""}</span>
        <small>{meter ? `${Math.round(meter.ratio * 100)}%${meter.stale ? " · stale" : ""}` : "Shown to the IT Administrator"}</small>
      </li>
    </ul>
  </section>;
}
export function OperationalOverview({ backend }: { backend: Backend }) {
  const summary = useRpc<{ projects: Row[]; headcount: Row[]; pending_on_me: number; my_open_checklists: number; cash_state: string }>(backend, "dashboard");
  return <details className="workflow-notifications" open><summary>Operational overview</summary><LoadState {...summary} />{summary.data && <>
    <p>Cash position: {summary.data.cash_state}. Pending decisions: {summary.data.pending_on_me}. My open checklists: {summary.data.my_open_checklists}.</p>
    {summary.data.projects.length > 0 && <ul className="progress-list" aria-label="Project progress">
      {summary.data.projects.map(project => {
        const value = Number(project.progress);
        const progress = project.progress != null && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : null;
        return <li key={String(project.code)}>
          <div className="progress-label"><strong>{text(project.code)}</strong><span>{text(project.health)} · {progress === null ? "Progress unavailable" : `${progress}% complete`}</span></div>
          {progress !== null && <progress value={progress} max={100} aria-label={`${text(project.code)} completion`} />}
        </li>;
      })}
    </ul>}
    <Records rows={summary.data.projects} columns={[["code", "Project"], ["health", "Health"], ["progress", "Progress %"]]} />
    <Records rows={summary.data.headcount} columns={[["division", "Division"], ["role_code", "Role"], ["people", "Active people"]]} />
  </>}</details>;
}
function Audit({ backend, data }: Props) {
  const integrity = useRpc<Row>(backend, "verify_audit");
  const [after, setAfter] = useState(0);
  return <section className="workflow-stack"><h3>Audit integrity</h3><LoadState {...integrity} />
    {backend === live && integrity.data && <p role="status">{integrity.data.ok ? "Chain verifies" : "Integrity failure"} · {text(integrity.data.checked)} events checked{integrity.data.first_bad_seq ? ` · First bad event ${text(integrity.data.first_bad_seq)}` : ""}</p>}
    {backend !== live && <p role="status">Sample audit events only. No cryptographic chain check ran in this walkthrough.</p>}
    <button onClick={integrity.reload}>{backend === live ? "Verify again" : "Refresh sample audit status"}</button>
    {data.profile.permissions.includes("audit.read") && <><AuditEvents backend={backend} after={after} onNext={setAfter} /><AuditArchive backend={backend} /></>}
  </section>;
}
function AuditArchive({ backend }: { backend: Backend }) {
  const [status, setStatus] = useState(""), [busy, setBusy] = useState(false);
  return <section className="workflow-stack"><h3>Local audit archive</h3>
    <button disabled={busy} onClick={async () => { setBusy(true); setStatus(""); try {
      const result = await backend.rpc("export_audit_archive", {}) as Row;
      const url = URL.createObjectURL(new Blob([JSON.stringify(result)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = `xelra-audit-${String(result.first_seq)}-${String(result.last_seq)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("Archive copy exported. Hot audit events were retained.");
    } catch (e) { setStatus((e as Error).message); } finally { setBusy(false); } }}>Export events older than twelve months</button>
    <label>Verify saved archive<input type="file" accept=".json,application/json" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; try {
      if (file.size > 20 * 1024 * 1024) throw Error("Choose an archive up to 20 MB.");
      const archive = JSON.parse(await file.text()) as Row;
      const result = await backend.rpc("verify_audit_archive", { p_id: archive.id, p_events: archive.events }) as Row;
      setStatus(result.ok ? `Archive verifies: ${text(result.checked)} events.` : "Archive integrity check failed.");
    } catch (e) { setStatus((e as Error).message); } }} /></label><p role="status">{status}</p>
  </section>;
}
function AuditEvents({ backend, after, onNext }: { backend: Backend; after: number; onNext: (n: number) => void }) {
  const events = useRpc<Row[]>(backend, "audit_page", { p_after: after });
  return <><LoadState {...events} /><Records state={events} rows={events.data || []} columns={[["seq", "Event"], ["at", "Time"], ["action", "Action"], ["entity", "Record type"]]} />
    <div className="actions"><button onClick={() => onNext(0)} disabled={!after}>First events</button><button disabled={(events.data?.length || 0) < 50} onClick={() => onNext(Number(events.data?.at(-1)?.seq))}>Next events</button></div></>;
}
/** The audit trail, shown in Settings › Company controls and on the IT Administrator's page. */
export function AuditPanel(props: Props) { return <Audit {...props} />; }
export default function BusinessWorkspace(props: Props & { mode: string }) {
  if (props.mode === 'projects' && props.data.profile.principal === 'client') return <ClientDashboard {...props} discussion={code => <ProjectThread key={code} {...props} code={code} />} />;
  if (props.mode === "projects") return <Projects {...props} />;
  if (props.mode === "people") return <People {...props} />;
  if (props.mode === "admin") return <Audit {...props} />;
  // Helpdesk is tickets only; registers and checklists live under People, the audit trail under Settings.
  return <Helpdesk {...props} />;
}
