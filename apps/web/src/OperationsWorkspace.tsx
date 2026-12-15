import { useState } from "react";
import type { Backend, Snapshot } from "./data";
import { Registers, Checklists } from "./BusinessWorkspace";
import { FinancialRecords } from "./FinanceWorkspace";
import DeliveryWork from './DeliveryWork';

export default function OperationsWorkspace({ mode, backend, data, onChanged, onDocuments }: {
  mode: "work-orders" | "maintenance" | "procurement" | "inventory";
  backend: Backend; data: Snapshot; onChanged: () => void; onDocuments: () => void;
}) {
  const [tab, setTab] = useState("records");
  const supplierAccess = data.profile.permissions.includes("suppliers.manage");
  return <div className="workflow-stack">
    {(mode === 'work-orders' || mode === 'maintenance') && <DeliveryWork backend={backend} data={data} kind={mode === 'maintenance' ? 'maintenance' : 'delivery'} onChanged={onChanged} />}
    <section className="calm-panel">
      <h2>{mode === "work-orders" ? "Project work and quality checks" : mode === "maintenance" ? "Asset maintenance tasks" : mode === "inventory" ? "Equipment and custody register" : "Purchasing workspace"}</h2>
      <p>{mode === "work-orders" ? "Create reusable project checklists, assign owners and due dates, and track each task to completion. Use the subject to identify the project or work package." : mode === "maintenance" ? "Use asset checklists for inspections and maintenance work. Record the asset reference, responsible person and due date, then complete the verified tasks." : mode === "inventory" ? "Record equipment, its identifying details and location. Open a record to update its condition, assign custody and review the history." : "Prepare requisitions with line items, supplier references and supporting documents. Submit requisitions to the existing approval workflow and follow their status."}</p>
      <p className="muted">{mode === "work-orders" ? "This is the implemented checklist workflow. Dedicated work-order costing, dispatch and contract certification remain outside it." : mode === "maintenance" ? "Recurring schedules, spare-parts reservations and maintenance costing require a later workflow." : mode === "inventory" ? "This register tracks assets and custody. It does not post stock movements or inventory valuation." : "Purchase orders and supplier bills can be prepared as drafts. Their release and payment routing still require acceptance."}</p>
      <button onClick={onDocuments}>Open document hub and templates</button>
    </section>
    {(mode === "work-orders" || mode === "maintenance") && <Checklists key={mode} backend={backend} data={data} onChanged={onChanged} kind={mode === "work-orders" ? "project" : "asset"} />}
    {mode === "inventory" && <Registers backend={backend} data={data} onChanged={onChanged} fixedModule="assets" />}
    {mode === "procurement" && <>
      {supplierAccess && <div className="actions" role="group" aria-label="Purchasing sections"><button aria-pressed={tab === "records"} onClick={() => setTab("records")}>Requisitions and purchasing drafts</button><button aria-pressed={tab === "suppliers"} onClick={() => setTab("suppliers")}>Suppliers</button></div>}
      {tab === "suppliers" && supplierAccess ? <Registers backend={backend} data={data} onChanged={onChanged} fixedModule="suppliers" /> : <FinancialRecords backend={backend} data={data} procurement />}
    </>}
  </div>;
}
