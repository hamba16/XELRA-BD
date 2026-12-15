import { useEffect, useState } from "react";
import { CountryAssignment } from "./CountryControls";
import { isCountryCode } from "./country";
import type { Backend, Snapshot } from "./data";
import { csvExport, parseCsv, statementCsv, groupMatches } from "../../../packages/lab/src/lib/finance";
import { reconcile, type Line } from "../../../packages/lab/src/lib/recon";
import { Action, DivisionField, LoadState, Records, RpcForm, options, text, useRpc, type Row } from "./workflow-ui";
import type { FinanceChartStyle } from "./workspace-preferences";
import { formatLegacyUgx } from "./money";
import { WORKSPACE_EMPTY_STATES } from "./reference/empty-states";
import { FigureRow, Panel } from './design/PageParts';
import { WorkbenchTabs } from './design/WorkbenchTabs';

type Props = { backend: Backend; data: Snapshot };
const money = (amount: number) => Number.isSafeInteger(amount) ? formatLegacyUgx(amount) : "Unavailable";
export function saveCsv(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function FinancialRecords(props: Props & { procurement?: boolean }) {
  return <FinancialRecordList key={`${props.data.profile.id}:${props.procurement ? "procurement" : "finance"}`} {...props} />;
}
function FinancialRecordList({ backend, data, procurement = false }: Props & { procurement?: boolean }) {
  const [offset, setOffset] = useState(0), [selected, setSelected] = useState<Row | null>(null);
  const list = useRpc<Row[]>(backend, "financial_page", { p_offset: offset }), profile = data.profile;
  const suppliers = useRpc<Row[]>(backend, "register_page", { p_module: "suppliers" });
  const manage = profile.permissions.includes("finance.manage");
  const procurementKinds = ["requisition", "purchase-order", "supplier-bill"];
  const kinds = procurement ? (manage ? procurementKinds : ["requisition"]) : (manage ? ["expense", "requisition", "invoice", "supplier-bill", "purchase-order"] : ["expense", "requisition"]);
  const rows = (list.data || []).filter(row => !procurement || procurementKinds.includes(String(row.kind)));
  const draftKey = `${procurement ? "procurement:" : ""}${selected?.id || "new"}:${selected?.version || 0}`;
  return <section className="workflow-stack"><LoadState {...list} />
    {procurement && !list.loading && !list.error && <p className="muted">Showing {rows.length} procurement records from this page of permitted financial records. Other pages may contain more.</p>}
    <Records state={list} empty={offset ? undefined : WORKSPACE_EMPTY_STATES[procurement ? "procurement" : "finance"]} rows={rows.map(row => ({ ...row, total_ugx: money(Number(row.total_ugx)) }))} columns={[["title", "Record"], ["country_code", "Region"], ["kind", "Type"], ["number", "Number"], ["total_ugx", "UGX"], ["approval_status", "Approval"], ["status", "Status"]]} onSelect={r => { if (r.status === "draft") setSelected(r); }} />
    <div className="actions"><button disabled={!offset} onClick={() => setOffset(n => n - 50)}>Previous financial records</button><button disabled={(list.data?.length || 0) < 50} onClick={() => setOffset(n => n + 50)}>Next financial records</button>{selected && <button onClick={() => setSelected(null)}>Create another draft</button>}</div>
    {rows.filter(r => r.created_by === profile.id).map(r => <div className="actions" key={String(r.id)}><span>{text(r.title)}</span>
      {r.status === "draft" && ["expense", "requisition"].includes(String(r.kind)) && <Action backend={backend} name="submit_financial_record" args={{ p_id: r.id }} onDone={list.reload}>Submit for approval</Action>}
      {r.approval_status === "pending" && <Action backend={backend} name="withdraw_request" args={{ p_id: r.request_id, p_reason: "Withdrawn by the owner" }} onDone={list.reload}>Withdraw claim</Action>}
      {["rejected", "cancelled"].includes(String(r.approval_status)) && <Action backend={backend} name="reopen_financial_record" args={{ p_id: r.id }} onDone={list.reload}>Reopen draft</Action>}
    </div>)}
    {manage && !profile.impersonation?.active && rows.filter(r => r.kind === 'invoice').map(row => <InvoiceActions key={`${row.id}:${row.version}`} backend={backend} data={data} row={row} onChanged={list.reload} />)}
    <button disabled={!rows.length} onClick={() => saveCsv(procurement ? "xelra-procurement-records.csv" : "xelra-financial-records.csv", csvExport(["number", "kind", "title", "division", "total_ugx", "status"], rows.map(r => [String(r.number || r.id), String(r.kind), String(r.title), String(r.division), Number(r.total_ugx), String(r.approval_status || r.status)])))}>Export visible records</button>
    {selected && <CountryAssignment backend={backend} profileId={profile.id} kind="financial" id={String(selected.id)} country={isCountryCode(selected.country_code) ? selected.country_code : null} version={Number(selected.version)} canManage={data.country?.can_manage ?? false} disabled={selected.status !== "draft"} onChanged={() => { setSelected(null); list.reload(); }} />}
    <RpcForm key={draftKey} initialKey={draftKey} backend={backend} profile={profile} name="save_financial_record" title={selected ? (procurement ? "Edit procurement draft" : "Edit financial draft") : (procurement ? "New procurement draft" : "New financial draft")} fields={[
      { name: "p_kind", label: "Record type", value: String(selected?.kind || (procurement ? "requisition" : "expense")), options: options(kinds), required: true },
      { ...DivisionField(profile), ...(selected ? { value: String(selected.division) } : {}) }, { name: "p_title", label: "Title", value: String(selected?.title || ""), required: true },
      { name: "lines", label: "Lines — CSV: description,quantity,unit_ugx (without a header)", type: "textarea", value: selected ? (selected.lines as Row[]).map(l => `"${String(l.description).replaceAll('"', '""')}",${l.quantity},${l.unit_ugx}`).join("\n") : "", required: true },
      { name: "p_project", label: "Project", value: String(selected?.project || ""), options: data.projects.map(p => ({ value: p.code, label: `${p.code} · ${p.title}` })) },
      { name: "p_supplier", label: "Supplier", value: String(selected?.supplier_id || ""), options: (Array.isArray(suppliers.data) ? suppliers.data : []).map(s => ({ value: String(s.id), label: String(s.title) })) },
      { name: "p_document", label: "Receipt or supporting document", value: String(selected?.document_id || ""), options: data.documents.map(d => ({ value: d.id, label: d.doc_no })) },
      { name: "p_due", label: "Due date", type: "date", value: String(selected?.due_on || "") },
    ]} build={v => {
      if (!kinds.includes(v.p_kind)) throw Error("Choose an available record type for this workspace.");
      const lines = parseCsv(v.lines, 100).map(r => { if (r.length !== 3 || !/^\d+$/.test(r[1]) || !/^\d+$/.test(r[2])) throw Error("Use three columns: description, whole quantity, whole unit amount."); return { description: r[0], quantity: Number(r[1]), unit_ugx: Number(r[2]) }; });
      return { p_kind: v.p_kind, p_division: v.p_division, p_title: v.p_title, p_lines: lines, p_project: v.p_project || null, p_supplier: v.p_supplier || null, p_document: v.p_document || null, p_due: v.p_due || null, p_id: selected?.id || null, p_version: selected?.version || 0 };
    }} onSaved={() => { setSelected(null); list.reload(); }}><p className="muted">{procurement ? "Requisitions use the existing approval workflow. Purchase-order and supplier-bill records remain drafts until their approval routing is agreed." : "Expenses require a receipt. Publish an invoice after linking its released, externally shared invoice document. Bills and purchase orders remain drafts."}</p></RpcForm>
  </section>;
}
function InvoiceActions({ backend, data, row, onChanged }: Props & { row: Row; onChanged: () => void }) {
  const [recording, setRecording] = useState(false), [receipt, setReceipt] = useState(() => crypto.randomUUID());
  return <details className="workflow-disclosure"><summary>Client invoice · {String(row.number)}</summary><div className="actions">
    <Action backend={backend} name="publish_client_invoice" args={{ p_id: row.id, p_version: row.version, p_visible: !row.client_visible }} onDone={onChanged}>{row.client_visible ? 'Stop invoice sharing' : 'Publish verified invoice'}</Action>
    {row.status === 'released' && <button type="button" onClick={() => setRecording(value => !value)}>Record payment</button>}
  </div>{recording && <RpcForm backend={backend} profile={data.profile} name="record_client_receipt" initialKey={String(row.id)} title="Record invoice receipt" fields={[
    { name: 'p_amount', label: 'Received amount (UGX)', type: 'number', required: true, min: 1 }, { name: 'p_reference', label: 'Payment reference', required: true }, { name: 'p_received', label: 'Received date', type: 'date', required: true },
  ]} build={v => ({ ...v, p_id: receipt, p_invoice: row.id, p_amount: Number(v.p_amount) })} onSaved={() => { setReceipt(crypto.randomUUID()); setRecording(false); onChanged(); }}><p>Records a received payment reference. Bank reconciliation remains separate.</p></RpcForm>}</details>;
}
function Journals({ backend, data }: Props) {
  const list = useRpc<Row[]>(backend, "journal_page"), profile = data.profile;
  return <section className="workflow-stack"><LoadState {...list} /><Records state={list} rows={list.data || []} columns={[["number", "Journal"], ["date", "Date"], ["description", "Description"], ["division", "Division"]]} />
    <button disabled={!list.data?.length} onClick={() => saveCsv("xelra-journals.csv", csvExport(["date", "journal_no", "account_code", "account_name", "description", "debit", "credit", "currency", "project_code", "division", "source_doc_no"], (list.data || []).flatMap(j => (j.lines as Row[]).map(l => [String(j.date), String(j.number), String(l.account_code), String(l.account_name || ""), String(j.description), Number(l.debit), Number(l.credit), "UGX", String(j.project || ""), String(j.division), String(j.source_doc_no || "")]))))}>Export journal lines</button>
    {profile.permissions.includes("journal.post") && <>
      <RpcForm backend={backend} profile={profile} name="save_account" title="Configure an account" fields={[{ name: "p_code", label: "Account code", required: true }, { name: "p_name", label: "Account name", required: true }]} onSaved={list.reload} />
      <RpcForm backend={backend} profile={profile} name="post_journal" title="Post a balanced internal journal" fields={[DivisionField(profile), { name: "p_date", label: "Journal date", type: "date", required: true }, { name: "p_number", label: "Journal number", required: true }, { name: "p_description", label: "Description", required: true }, { name: "lines", label: "Lines — CSV: account_code,debit,credit (without a header)", type: "textarea", required: true }]}
        build={v => ({ p_division: v.p_division, p_date: v.p_date, p_number: v.p_number, p_description: v.p_description, p_lines: parseCsv(v.lines, 100).map(r => { if (r.length !== 3 || !/^\d+$/.test(r[1]) || !/^\d+$/.test(r[2])) throw Error("Use account code, whole debit and whole credit."); return { account_code: r[0], debit: Number(r[1]), credit: Number(r[2]) }; }) })} onSaved={list.reload} submit="Post journal" />
    </>}
  </section>;
}
function Payroll({ backend, data }: Props) {
  const workspace = useRpc<{ periods: Row[]; lines: Row[]; payslips: Row[] }>(backend, "payroll_workspace"), profile = data.profile;
  return <section className="workflow-stack"><p className="notice">Shadow payroll uses verified PAYE tables and explicitly supplied deductions. These records do not execute payments or establish statutory accuracy.</p><LoadState {...workspace} />
    <Records state={workspace} rows={workspace.data?.periods || []} columns={[["title", "Period"], ["starts", "Start"], ["ends", "End"], ["status", "Status"]]} />
    <Records state={workspace} rows={(workspace.data?.lines || []).map(row => ({ ...row, gross_ugx: money(Number(row.gross_ugx)), paye_ugx: money(Number(row.paye_ugx)), net_ugx: money(Number(row.net_ugx)), variance_ugx: money(Number(row.variance_ugx)) }))} columns={[["person_id", "Employee"], ["gross_ugx", "Gross UGX"], ["paye_ugx", "PAYE UGX"], ["net_ugx", "Net UGX"], ["variance_ugx", "Shadow variance UGX"]]} />
    <h3>My shadow payslips</h3><Records state={workspace} rows={(workspace.data?.payslips || []).map(row => ({ ...row, gross_ugx: money(Number(row.gross_ugx)), paye_ugx: money(Number(row.paye_ugx)), other_deductions_ugx: money(Number(row.other_deductions_ugx)), net_ugx: money(Number(row.net_ugx)) }))} columns={[["period", "Period"], ["gross_ugx", "Gross UGX"], ["paye_ugx", "PAYE UGX"], ["other_deductions_ugx", "Other deductions"], ["net_ugx", "Net UGX"]]} />
    <button disabled={!workspace.data?.payslips.length} onClick={() => saveCsv("xelra-my-shadow-payslips.csv", csvExport(["period", "gross_ugx", "paye_ugx", "other_deductions_ugx", "net_ugx", "mode"], (workspace.data?.payslips || []).map(p => [String(p.period), Number(p.gross_ugx), Number(p.paye_ugx), Number(p.other_deductions_ugx), Number(p.net_ugx), "shadow"])))}>Export my shadow payslips</button>
    {profile.permissions.includes("payroll.prepare") && <>
      {workspace.data?.periods.map(p => <div key={String(p.id)} className="actions"><span>{text(p.title)}</span>{p.status !== "locked" && <Action backend={backend} name={p.status === "preparing" ? "submit_payroll_period" : "lock_payroll_period"} args={{ p_id: p.id }} onDone={workspace.reload}>{p.status === "preparing" ? "Submit for HR and department review" : "Lock approved period"}</Action>}</div>)}
      <RpcForm backend={backend} profile={profile} name="create_payroll_period" title="Prepare a shadow period" fields={[DivisionField(profile), { name: "p_title", label: "Period title", required: true }, { name: "p_starts", label: "Starts", type: "date", required: true }, { name: "p_ends", label: "Ends", type: "date", required: true }]} onSaved={workspace.reload} />
      {!!workspace.data?.periods.some(p => p.status === "preparing") && <RpcForm key={workspace.data.periods.map(p => p.id).join()} backend={backend} profile={profile} name="save_payroll_line" title="Payroll inputs" fields={[
        { name: "p_period", label: "Period", options: workspace.data.periods.filter(p => p.status === "preparing").map(p => ({ value: String(p.id), label: String(p.title) })), required: true },
        { name: "p_person", label: "Employee", options: data.people.map(p => ({ value: p.id, label: p.full_name })), required: true },
        { name: "p_gross", label: "Gross UGX", type: "number", min: 0, required: true }, { name: "p_deductions", label: "Other authorised deductions UGX", type: "number", min: 0, required: true },
        { name: "p_note", label: "Input source and deduction authority", type: "textarea", required: true }, { name: "p_expected", label: "Comparison net UGX", type: "number", min: 0 },
      ]} onSaved={workspace.reload} />}
    </>}
  </section>;
}
function Reconciliation({ profileId }: { profileId: string }) {
  const storageKey = `xelra-reconciliation:${profileId}`;
  const [saved] = useState(() => { try { return JSON.parse(sessionStorage.getItem(storageKey) || "{}") as { bank?: Line[]; ledger?: Line[]; reviewed?: { bank: string[]; ledger: string[]; at: string }[] }; } catch { return {}; } });
  const [bank, setBank] = useState<Line[]>(saved.bank || []), [ledger, setLedger] = useState<Line[]>(saved.ledger || []), [error, setError] = useState(""), [duplicates, setDuplicates] = useState(0);
  const [reviewed, setReviewed] = useState<{ bank: string[]; ledger: string[]; at: string }[]>(saved.reviewed || []), [selectedBank, setSelectedBank] = useState<string[]>([]), [selectedLedger, setSelectedLedger] = useState<string[]>([]);
  const [mapping, setMapping] = useState({ reference: "reference", date: "date", amount: "amount", description: "description" });
  useEffect(() => { try { sessionStorage.setItem(storageKey, JSON.stringify({ bank, ledger, reviewed })); } catch { setError("This reconciliation could not be saved in this tab. Export the review history before leaving."); } }, [storageKey, bank, ledger, reviewed]);
  const importFile = async (file: File | undefined, target: "bank" | "ledger") => {
    if (!file) return; setError("");
    try {
      if (file.size > 2_000_000) throw Error("Choose a CSV file up to 2 MB.");
      const parsed = statementCsv(await file.text(), mapping);
      if (target === "bank") setBank(parsed.lines); else setLedger(parsed.lines);
      setDuplicates(parsed.duplicates); setReviewed([]); setSelectedBank([]); setSelectedLedger([]);
    } catch (e) { setError((e as Error).message); }
  };
  const bankOpen = bank.filter(l => !reviewed.some(r => r.bank.includes(l.id))), ledgerOpen = ledger.filter(l => !reviewed.some(r => r.ledger.includes(l.id)));
  const suggestions = reconcile(bankOpen, ledgerOpen);
  const select = (id: string, list: string[], setter: (value: string[]) => void) => setter(list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  return <section className="workflow-stack"><p>Shadow reconciliation. Import UTF-8 CSV with columns reference,date,amount,description. Dates use YYYY-MM-DD; amounts are signed whole UGX. Files stay in this browser. Matches require review and never post journals.</p>
    <details><summary>CSV column mapping</summary><div className="form-grid">{(Object.keys(mapping) as (keyof typeof mapping)[]).map(key => <label key={key}>{key} column<input value={mapping[key]} onChange={e => setMapping(m => ({ ...m, [key]: e.target.value }))} /></label>)}</div></details>
    <div className="form-grid"><label>Bank CSV<input type="file" accept=".csv,text/csv" onChange={e => void importFile(e.target.files?.[0], "bank")} /></label><label>Ledger CSV<input type="file" accept=".csv,text/csv" onChange={e => void importFile(e.target.files?.[0], "ledger")} /></label></div>
    {error && <p role="alert" className="notice error">{error}</p>}<p>{duplicates} duplicate rows ignored · {suggestions.auto.length} high-confidence suggestions · {reviewed.length} reviewed matches</p>
    <div className="form-grid">{([["Bank lines", bankOpen, selectedBank, setSelectedBank], ["Ledger lines", ledgerOpen, selectedLedger, setSelectedLedger]] as const).map(([label, lines, selected, setter]) => <fieldset key={label}><legend>{label}</legend>{lines.map(line => <label className="check-row" key={line.id}><input type="checkbox" checked={selected.includes(line.id)} onChange={() => select(line.id, selected, setter)} />{line.id} · {line.amount} · {line.text}</label>)}</fieldset>)}</div>
    <button disabled={!selectedBank.length || !selectedLedger.length} onClick={() => {
      try {
        const b = bankOpen.filter(l => selectedBank.includes(l.id)), l = ledgerOpen.filter(l => selectedLedger.includes(l.id));
        if (b.length > 6 || l.length > 6 || (b.length > 1 && l.length > 1)) throw Error("Review one-to-one, one-to-many or many-to-one groups, with at most six candidates.");
        if (b.length === 1 && l.length > 1 && !groupMatches(b[0], l).some(g => g.length === l.length)) throw Error("Split amounts and dates do not agree.");
        if (l.length === 1 && b.length > 1 && !groupMatches(l[0], b).some(g => g.length === b.length)) throw Error("Grouped amounts and dates do not agree.");
        if (b.reduce((s, x) => s + x.amount, 0) !== l.reduce((s, x) => s + x.amount, 0) || Math.abs(Date.parse(b[0].date) - Date.parse(l[0].date)) > 7 * 86400000) throw Error("Amounts must agree exactly and dates must be within seven days.");
        setReviewed(r => [...r, { bank: selectedBank, ledger: selectedLedger, at: new Date().toISOString() }]); setSelectedBank([]); setSelectedLedger([]); setError("");
      } catch (e) { setError((e as Error).message); }
    }}>Confirm selected match</button>
    <button disabled={!reviewed.length} onClick={() => saveCsv("xelra-shadow-reconciliation.csv", csvExport(["bank_references", "ledger_references", "reviewed_at", "mode"], reviewed.map(r => [r.bank.join(";"), r.ledger.join(";"), r.at, "shadow"])))}>Export review history</button>
  </section>;
}
function FinanceOverview({ backend, data, chartStyle, onTab }: Props & { chartStyle: FinanceChartStyle; onTab?: (tab: string) => void }) {
  const records = useRpc<Row[]>(backend, "financial_page", { p_offset: 0 });
  const payroll = useRpc<{ periods: Row[]; lines: Row[]; payslips: Row[] }>(backend, "payroll_workspace");
  const rows = records.data || [];
  const total = rows.reduce((sum, row) => {
    const amount = Number(row.total_ugx);
    return Number.isFinite(amount) ? sum + amount : sum;
  }, 0);
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, label: date.toLocaleString("en-UG", { month: "short" }), total: 0 };
  });
  for (const row of rows) {
    const date = new Date(String(row.created_at || ""));
    if (!Number.isFinite(date.getTime())) continue;
    const month = months.find(item => item.key === `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
    const amount = Number(row.total_ugx);
    if (month && Number.isFinite(amount)) month.total += amount;
  }
  const maxAmount = Math.max(0, ...months.map(month => month.total));
  const points = months.map((month, index) => ({
    ...month,
    x: 54 + index * 106,
    y: 190 - (maxAmount ? month.total / maxAmount * 142 : 0),
  }));
  const stages = new Map<string, number>();
  for (const row of rows) {
    const stage = String(row.approval_status || row.status || "unavailable").replaceAll("_", " ");
    stages.set(stage, (stages.get(stage) || 0) + 1);
  }
  const stageRows = [...stages.entries()].sort((a, b) => b[1] - a[1]);
  const pendingCount = rows.filter(row => row.approval_status === "pending").length;
  const payrollNet = (payroll.data?.lines || []).reduce((sum, row) => sum + Number(row.net_ugx || 0), 0);
  const dashboard = useRpc<{ cash_state: string }>(backend, "dashboard");
  const cashUnset = !dashboard.data?.cash_state || /not configured|no opening/i.test(dashboard.data.cash_state);
  const projects = data.projects;
  const budget = projects.reduce((n, p) => n + (p.budget_ugx || 0), 0), actual = projects.reduce((n, p) => n + (p.actual_ugx || 0), 0);
  const billsDue = rows.filter(row => row.kind === "supplier-bill" && row.status !== "paid" && (() => { const due = new Date(`${String(row.due_on || "")}T00:00:00`).getTime(); return Number.isFinite(due) && due - Date.now() <= 14 * 86400000; })()).length;
  const periods = [...(payroll.data?.periods || [])].sort((a, b) => String(b.starts || "").localeCompare(String(a.starts || "")));
  const period = periods[0];
  const stepIndex = !period ? -1 : period.status === "preparing" ? 0 : period.status === "locked" ? 2 : period.status === "paid" ? 3 : 1;
  const short = (n: number) => `UGX ${n >= 1e9 ? `${(n / 1e9).toFixed(2)}bn` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}m` : Math.round(n).toLocaleString("en-GB")}`;
  return <section className="finance-overview calm-page">
    <LoadState {...records} reload={records.reload} />
    <FigureRow items={[
      { label: "Cash position", value: dashboard.data ? (cashUnset ? "Not set up yet" : String(dashboard.data.cash_state)) : dashboard.error ? "Unavailable" : "…" },
      { label: "Budget against actual", value: budget ? `${Math.round(actual / budget * 100)}%` : "—" },
      { label: "Awaiting approval", value: pendingCount, alert: pendingCount > 0 },
      { label: "Bills due in 14 days", value: records.error ? "—" : billsDue },
    ]} />
    <div className="calm-row">
      <section className="finance-context" aria-labelledby="finance-cashflow"><h2 id="finance-cashflow">Cash flow · next 13 weeks</h2>
        <p className="finance-empty-chart">{cashUnset
          ? "Appears once an opening balance is recorded. It projects budget burn, billing, payroll and approved requisitions forward."
          : "The 13-week forecast is not built yet. The opening balance is recorded."}</p>
      </section>
      <Panel id="finance-payroll" title={period ? `Payroll · ${text(period.title)}` : "Payroll"} quiet action={onTab && <button type="button" className="calm-link" onClick={() => onTab("payroll")}>Open payroll →</button>}>
        <ol className="calm-steps" aria-label="Payroll steps">{["Prepare", "Approve", "Lock", "Pay"].map((step, i) =>
          <li key={step} className={i < stepIndex ? "is-done" : i === stepIndex ? "is-current" : undefined}><i aria-hidden="true">{i + 1}</i>{step}</li>)}</ol>
        <p className="calm-empty">{payroll.error ? "Payroll is not available to your profile." : period ? `${payroll.data?.lines.length || 0} lines · shadow data${payroll.data?.lines.length ? ` · net ${money(payrollNet)}` : ""}` : "No payroll period has been started."}</p>
      </Panel>
    </div>
    <div className="calm-trio">
      <Panel id="finance-budget" title="Budget against actual" quiet>
        {projects.length ? <ul className="calm-list">{projects.map(p => <li key={p.code}><span><strong><span className={`code is-${p.division === "ENG" ? "eng" : p.division === "AMG" ? "amg" : "neutral"}`}>{p.code}</span> {p.title}</strong></span><span className="calm-meta">{short(p.actual_ugx || 0).replace(/^UGX /, "")} of {p.budget_ugx ? short(p.budget_ugx).replace(/^UGX /, "") : "—"}</span></li>)}</ul>
          : <p className="calm-empty">No projects in view.</p>}
      </Panel>
      <Panel id="finance-recon" title="Reconciliation" quiet action={onTab && <button type="button" className="calm-link" onClick={() => onTab("reconciliation")}>Import statement →</button>}>
        <p className="calm-empty">Import a bank or mobile-money statement to match its lines against XELRA's records.</p>
      </Panel>
      <Panel id="finance-tax" title="Tax calendar" quiet>
        <p className="calm-empty">Filing dates are not set up yet. VAT, withholding and PAYE amounts are recorded on each financial record.</p>
      </Panel>
    </div>
    <figure className="finance-chart-card calm-panel">
      <figcaption><div><h2>Record value over time</h2><p>Monthly totals · last six months</p>{rows.length > 0 && <small className="calm-meta">{`${rows.length} records in this view`}</small>}</div><span className="chart-unit">UGX</span></figcaption>
      {rows.length ? <>
        <svg className="finance-chart" viewBox="0 0 640 250" role="img" aria-label={`Monthly financial record value, displayed as a ${chartStyle} chart`}>
          {[48, 95, 143, 190].map(y => <line key={y} x1="52" x2="592" y1={y} y2={y} className="chart-gridline" />)}
          {chartStyle === "columns" && points.map(point => <rect key={point.key} x={point.x - 20} y={point.y} width="40" height={190 - point.y} rx="2" className="chart-column" />)}
          {chartStyle === "area" && <polygon points={`${points[0].x},190 ${points.map(point => `${point.x},${point.y}`).join(" ")} ${points[points.length - 1].x},190`} className="chart-area" />}
          {chartStyle !== "columns" && <polyline points={points.map(point => `${point.x},${point.y}`).join(" ")} className="chart-line" />}
          {chartStyle !== "columns" && points.map(point => <circle key={point.key} cx={point.x} cy={point.y} r="4" className="chart-point" />)}
          {points.map(point => <text key={point.key} x={point.x} y="222" textAnchor="middle" className="chart-label">{point.label}</text>)}
        </svg>
        <ul className="finance-chart-values">{points.map(point => <li key={point.key}><span>{point.label}</span><strong>{money(point.total)}</strong></li>)}</ul>
      </> : <p className="finance-empty-chart">No financial records are available to plot for this view.</p>}
      <p className="finance-footnote">These are workflow records ({stageRows.map(([stage, count]) => `${count} ${stage}`).join(" · ") || "none yet"}), not cash movement or a bank balance.</p>
    </figure>
  </section>;
}
export default function FinanceWorkspace({ ...props }: Props & { chartStyle: FinanceChartStyle }) {
  // People without a finance role see only their own claims and pay: no company-wide overview.
  const perms = props.data.profile.permissions;
  const personal = !["finance.read", "finance.manage", "payroll.read"].some(p => perms.includes(p));
  const [tab, setTab] = useState(personal ? "records" : "overview");
  const tabs = personal ? ["records", "payroll"] : ["overview", "records", "payroll", ...(perms.includes("finance.read") ? ["journals", "reconciliation"] : [])];
  return <WorkbenchTabs label="Finance workspace" value={tab} onChange={setTab} tabs={tabs.map(value => ({
    value, label: value[0].toUpperCase() + value.slice(1), retain: value !== "overview",
    content: value === "overview" ? <FinanceOverview {...props} onTab={setTab} /> : value === "records" ? <FinancialRecords {...props} /> : value === "payroll" ? <Payroll {...props} /> : value === "journals" ? <Journals {...props} /> : <Reconciliation profileId={props.data.profile.id} />,
  }))} />;
}
