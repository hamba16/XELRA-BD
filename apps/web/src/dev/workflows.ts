// Synthetic adapters only. This module is reachable solely through the DEV import.
import type { Profile, Snapshot } from "../data";
import { sampleCountry, sampleCountryCapabilities, sampleMatchesRegion, sampleRegion } from './country-samples';
type Row = Record<string, unknown>;
const names = new Set(["create_ticket", "ticket_page", "ticket_detail", "reply_ticket", "update_ticket", "save_project", "project_detail", "save_milestone", "people_workspace", "add_contract", "adjust_leave", "capture_attendance", "change_person_status", "register_page", "create_record", "record_detail", "update_record", "assign_asset", "return_asset", "checklist_workspace", "create_checklist_template", "start_checklist", "check_checklist_item", "complete_checklist", "notification_page", "read_notification", "verify_audit", "audit_page", "financial_page", "save_financial_record", "submit_financial_record", "reopen_financial_record", "journal_page", "save_account", "post_journal", "payroll_workspace", "create_payroll_period", "save_payroll_line", "submit_payroll_period", "lock_payroll_period"]);
export function createWorkflowSamples(profile: Profile, snapshot: Snapshot) {
  for (const name of ["audit_finding_page", "submit_audit_finding", "dashboard", "health", "set_support_calendar", "assign_project_member", "project_thread", "post_project_message", "timesheet_page", "save_timesheet", "submit_timesheet", "export_audit_archive", "verify_audit_archive"]) names.add(name);
  for (const name of ['regional_register_page', 'regional_financial_page', 'regional_dashboard', 'assign_country']) names.add(name);
  for (const name of ['client_invoices', 'publish_client_invoice', 'record_client_receipt']) names.add(name);
  const tables = new Map<string, Row[]>();
  const table = (name: string) => { if (!tables.has(name)) tables.set(name, []); return tables.get(name)!; };
  const can = (permission: string) => profile.permissions.includes(permission);
  const curatedDemo = profile.id.startsWith("dev-") || ["test-showcase", "test-it", "test-auditor"].includes(profile.id);
  // Synthetic Asset Management portfolio so the module has something to show in the walkthrough.
  const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  const at = (offset: number, time = "09:00") => `${day(offset)}T${time}:00.000Z`;
  const asset = (title: string, asset_class: string, location: string, condition: string, value_ugx: number, last: number, next: number, project: string | null, owner_client: string, notes: string[]) => ({
    id: crypto.randomUUID(), module: "portfolio", division: "AMG", title, status: "active", version: 1, owner_id: profile.id, created_at: new Date().toISOString(),
    data: { asset_class, location, condition, value_ugx, last_survey: day(last), next_survey: day(next), project, owner_client,
      surveys: notes.map((note, i) => ({ date: day(last - (notes.length - 1 - i) * 180), condition: i === notes.length - 1 ? condition : "good", note, by: "Sample Surveyor" })) },
  });
  table("registers").push(
    asset("Lakeside residential block A", "Building", "Munyonyo, Kampala", "good", 2850000000, -40, 140, "P022", "Sample property owner", ["Handover survey. No defects.", "Minor façade staining on the east elevation."]),
    asset("Lakeside residential block B", "Building", "Munyonyo, Kampala", "fair", 2400000000, -200, 12, "P022", "Sample property owner", ["Handover survey.", "Roof membrane blistering over stair core. Monitor. Has the affected area changed since the previous inspection, and should the next review be brought forward?"]),
    asset("Ntinda commercial plot 14", "Land", "Ntinda, Kampala", "good", 1100000000, -90, 90, null, "Dreniak portfolio", ["Boundary beacons verified."]),
    asset("Gulu feeder road, km 0–12", "Road", "Gulu district", "poor", 4300000000, -380, -15, "P027", "Sample local authority", ["Baseline condition survey.", "Potholing between km 4 and km 7; drainage blocked at two culverts."]),
    asset("Kiteezi footbridge", "Bridge", "Kiteezi, Wakiso", "critical", 680000000, -60, 5, null, "Sample district authority", ["Deck timber decay at mid-span. Load restriction recommended."]),
    asset("Entebbe office generator", "Plant and equipment", "Entebbe office", "fair", 95000000, -30, 60, null, "Dreniak portfolio", ["Service due; minor oil leak."]),
    asset("Mbarara water reservoir", "Water and drainage", "Mbarara", "good", 1750000000, -120, 25, null, "Sample water utility", ["Structure sound; inlet screen cleaned."]),
    { id: "sample-register-asset", module: "assets", division: "ENG", title: "Total station TS-04", status: "active", version: 1, owner_id: profile.id, expires_on: null, data: { asset_class: "Survey equipment", location: "Kampala office", condition: "good", serial: "SAMPLE-TS-04" } },
    { id: "sample-register-certification", module: "certifications", division: "ENG", title: "Site safety certificate · Sample Surveyor", status: "active", version: 1, owner_id: profile.id, expires_on: day(18), data: { issuer: "Sample Training Provider", reference: "SAMPLE-HSE-014" } },
    { id: "sample-register-supplier", module: "suppliers", division: "COR", title: "Sample Materials Supplier", status: "active", version: 1, owner_id: profile.id, expires_on: null, data: { category: "Building materials", reference: "SAMPLE-SUP-008", note: "Synthetic supplier record for walkthrough only." } },
    { id: "sample-register-contract", module: "contracts", division: "ENG", title: "Sample Engineer · Fixed-term appointment", status: "active", version: 1, owner_id: profile.id, expires_on: day(210), data: { description: "Synthetic employment register entry." } },
    { id: "sample-register-benefit", module: "benefits", division: "COR", title: "Staff medical cover · sample plan", status: "active", version: 1, owner_id: profile.id, expires_on: day(90), data: { description: "Illustrative benefits record; no provider or entitlement is configured." } },
    { id: "sample-register-recruitment", module: "recruitment", division: "ENG", title: "Graduate surveyor · sample vacancy", status: "active", version: 1, owner_id: profile.id, expires_on: day(30), data: { description: "Synthetic recruitment record." } },
    { id: "sample-register-appraisal", module: "appraisals", division: "ENG", title: "Sample Engineer · quarterly review", status: "active", version: 1, owner_id: profile.id, expires_on: day(24), data: { description: "Synthetic appraisal record; no rating is implied." } },
  );
  table("milestones").push(
    { id: "sample-milestone-1", project: "P014", title: "Topographic field survey", due_on: day(-3), completed_at: at(-4), published: true },
    { id: "sample-milestone-2", project: "P014", title: "Drainage options review", due_on: day(8), completed_at: null, published: true },
    { id: "sample-milestone-3", project: "P022", title: "Building condition inspections", due_on: day(5), completed_at: null, published: false },
  );
  table("project_messages").push(
    { id: "sample-project-message-1", project: "P014", body: "Survey control points checked. The east boundary needs one additional level run. Drainage options review: Which survey levels and drawing revision support the proposed drainage alignment?", author: "Sample Project Engineer", created_at: at(-1, "14:20") },
    { id: "sample-project-message-2", project: "P022", body: "Block B roof inspection is booked for the next site visit.", author: "Sample Asset Surveyor", created_at: at(-2, "10:15") },
  );
  for (const person_id of new Set([profile.id, "sample-engineer", "sample-surveyor", "sample-asset-manager"])) {
    table("timesheets").push(
      { id: `sample-timesheet-${person_id}`, person_id, starts: day(-7), ends: day(-1), status: "draft", approval_status: null, lines: [{ date: day(-3), hours: 6, description: "Site survey and field notes", project: "P014" }] },
    );
    table("contracts").push(
      { id: `sample-contract-${person_id}`, person_id, title: "Engineering appointment · sample", starts: day(-180), ends: day(185) },
    );
    table("leave").push(
      { id: `sample-leave-accrual-${person_id}`, person_id, kind: "annual leave", units: 18, reason: "Illustrative opening balance for the walkthrough" },
      { id: `sample-leave-approved-${person_id}`, person_id, kind: "annual leave", units: -2, reason: "Approved sample leave · 14–15 December" },
    );
    table("attendance").push(
      { id: `sample-attendance-in-${person_id}`, person_id, client: `sample-attendance-client-${person_id}`, kind: "login", at: at(0, "08:42") },
    );
  }
  table("templates").push(
    { id: "sample-template-site-quality", title: "Site quality walk", division: "ENG", kind: "quality", items: ["Review site diary and drawings", "Record safety observations", "Assign follow-up owner"] },
    { id: "sample-template-asset-survey", title: "Asset condition survey", division: "AMG", kind: "asset", items: ["Confirm asset identity", "Record condition and location", "Set next survey date"] },
  );
  table("runs").push(
    { id: "sample-run-site-quality", title: "Site quality walk", subject: "P014 · Kampala infrastructure survey", due_on: day(2), owner_id: profile.id, status: "open", version: 1, items: [{ title: "Review site diary and drawings", done: true }, { title: "Record safety observations", done: false }, { title: "Assign follow-up owner", done: false }] },
  );
  table("tickets").push(
    { id: "sample-ticket-1", title: "Cannot open the site survey template", description: "The saved template opens, but the project selector is blank on this device.", category: "Application access", status: "acknowledged", priority: 2, division: profile.divisions[0] || "COR", created_by: profile.id, version: 1, assigned_to: "Sample IT Support" },
    { id: "sample-ticket-2", title: "Request access to the project folder", description: "Please check project membership for the sample survey team.", category: "Access request", status: "open", priority: 3, division: profile.divisions[0] || "COR", created_by: profile.id, version: 1, assigned_to: null },
  );
  table("messages").push(
    { id: "sample-ticket-message", ticket_id: "sample-ticket-1", body: "We are checking the project membership and browser version.", actor: "Sample IT Support", at: at(-1, "15:10") },
  );
  table("calendars").push(
    { id: "sample-calendar-eng", division: "ENG", calendar: { timeZone: "Africa/Kampala", weekdays: { 1: [[510, 1020]], 2: [[510, 1020]], 3: [[510, 1020]], 4: [[510, 1020]], 5: [[510, 1020]] }, workingDayMinutes: 510, holidays: [] } },
  );
  table("notifications").push(
    { id: "sample-notification-1", event: "approval.waiting", read_at: null, failed_at: null, created_at: at(-1, "08:30") },
    { id: "sample-notification-2", event: "document.released", read_at: at(-2, "11:15"), failed_at: null, created_at: at(-2, "10:45") },
  );
  table("audit").push(
    { id: "sample-audit-1", seq: 1, at: at(-3), actor: "Sample Project Engineer", action: "project.milestone.completed", entity_id: "P014" },
    { id: "sample-audit-2", seq: 2, at: at(-1), actor: "Sample IT Support", action: "helpdesk.ticket.acknowledged", entity_id: "sample-ticket-1" },
  );
  table("findings").push(
    { id: "sample-finding-1", project: "P014", title: "Supporting field note missing a date", body: "The sample observation needs a capture date before review.", seat_holder: "Sample Auditor", initials: "SA", approval_status: "pending" },
  );
  table("financial").push(
    { id: "sample-financial-1", created_by: profile.id, version: 1, created_at: at(-8), kind: "expense", title: "Field transport · P014", division: "ENG", lines: [{ description: "Site transport", quantity: 1, unit_ugx: 180000 }], total_ugx: 180000, status: "submitted", approval_status: "pending", document_id: "sample-document-3", project: "P014" },
    { id: "sample-financial-2", created_by: profile.id, version: 1, created_at: at(-16), kind: "supplier-bill", title: "Survey consumables · sample", division: "ENG", lines: [{ description: "Survey consumables", quantity: 4, unit_ugx: 75000 }], total_ugx: 300000, status: "draft", approval_status: null, project: "P014", due_on: day(12) },
    { id: "sample-financial-3", created_by: "sample-finance-officer", version: 1, created_at: at(-33), kind: "invoice", title: "Asset inspection services · sample", division: "AMG", lines: [{ description: "Condition assessment", quantity: 1, unit_ugx: 950000 }], total_ugx: 950000, status: "approved", approval_status: "approved", project: "P022", due_on: day(7) },
  );
  table("accounts").push(
    { id: "sample-account-cash", code: "1010", name: "Operating bank" },
    { id: "sample-account-expense", code: "6100", name: "Project operating costs" },
  );
  table("journals").push(
    { id: "sample-journal-1", number: "SAMPLE-JRN-001", date: day(-9), description: "Field transport · P014", division: "ENG", project: "P014", source_doc_no: "DRN-ENG-P014-RPT-0001-R00", lines: [{ account_code: "6100", account_name: "Project operating costs", debit: 180000, credit: 0 }, { account_code: "1010", account_name: "Operating bank", debit: 0, credit: 180000 }] },
  );
  table("periods").push(
    { id: "sample-payroll-period", title: "November 2026 · shadow preparation", starts: "2026-11-01", ends: "2026-11-30", division: "COR", status: "preparing" },
  );
  for (const row of [...table('registers'), ...table('financial')]) Object.assign(row, { country_code: 'UG', entity_id: 'dreniak-limited' });
  const require = (permission: string) => { if (!can(permission)) throw Error("This action is not assigned to your profile."); };
  const add = (name: string, row: Row) => { const record = { id: crypto.randomUUID(), created_at: new Date().toISOString(), created_by: profile.id, version: 1, ...(['registers', 'financial'].includes(name) ? { country_code: 'UG', entity_id: 'dreniak-limited' } : {}), ...row }; table(name).unshift(record); return record; };
  const find = (name: string, id: unknown) => { const row = table(name).find(r => r.id === id); if (!row) throw Error("This record is not available."); return row; };
  const log = (action: string, entity: unknown, detail?: Row) => add("audit", { seq: table("audit").length + 1, at: new Date().toISOString(), actor: profile.name, action, entity_id: entity, detail });
  const registerPermission = (module: unknown) => ["benefits", "recruitment", "appraisals", "contracts"].includes(String(module)) ? "hr.manage" : module === "suppliers" ? "suppliers.manage" : "registers.manage";
  return {
    has: (name: string) => names.has(name),
    audit: (action: string, entity: string, detail: Row) => { log(action, entity, detail); },
    async rpc(name: string, a: Row): Promise<unknown> {
      const regional = name.startsWith('regional_');
      const country = regional ? sampleRegion(a.p_country) : undefined;
      if (regional) name = name.slice('regional_'.length);
      switch (name) {
        case 'client_invoices': {
          if (!snapshot.projects.some(p => p.code === a.p_project)) throw Error('This project is not available to you.');
          return structuredClone(table('financial').filter(r => r.kind === 'invoice' && r.project === a.p_project && (can('finance.read') || (profile.principal === 'client' && r.client_visible && r.status === 'released'))).map(r => {
            const paid = table('receipts').filter(p => p.invoice === r.id).reduce((sum, p) => sum + Number(p.amount), 0);
            return { id: r.id, title: r.title, number: r.number || r.id, total_ugx: r.total_ugx, status: r.status, version: r.version, client_visible: r.client_visible, due_on: r.due_on, document_id: r.document_id, recorded_paid_ugx: paid, outstanding_ugx: Number(r.total_ugx) - paid };
          }));
        }
        case 'publish_client_invoice': {
          require('finance.manage'); const r = find('financial', a.p_id);
          if (r.kind !== 'invoice' || r.version !== a.p_version) throw Error('This invoice changed. Refresh before publishing.');
          if (a.p_visible && !snapshot.documents.some(d => d.id === r.document_id && d.project === r.project && d.status === 'released' && d.external_shared && d.doc_no.split('-')[3] === 'INV')) throw Error('Link a released, externally shared invoice document in this project first.');
          r.client_visible = Boolean(a.p_visible); if (a.p_visible) r.status = 'released'; r.version = Number(r.version) + 1; return r.version;
        }
        case 'record_client_receipt': {
          require('finance.manage'); const r = find('financial', a.p_invoice), previous = table('receipts').find(p => p.id === a.p_id);
          if (previous) { if (previous.invoice === r.id && previous.amount === a.p_amount && previous.reference === a.p_reference && previous.received === a.p_received) return previous.id; throw Error('This payment identifier is already in use.'); }
          const paid = table('receipts').filter(p => p.invoice === r.id).reduce((sum, p) => sum + Number(p.amount), 0);
          if (r.status !== 'released' || !Number.isSafeInteger(a.p_amount) || Number(a.p_amount) <= 0 || Number(a.p_amount) > Number(r.total_ugx) - paid || !String(a.p_reference || '').trim() || !a.p_received || String(a.p_received) > new Date().toISOString().slice(0,10)) throw Error('Provide a valid receipt within the remaining invoice balance.');
          if (table('receipts').some(p => p.invoice === r.id && p.reference === a.p_reference)) throw Error('This payment reference is already recorded.');
          table('receipts').push({ id: a.p_id, invoice: r.id, amount: a.p_amount, reference: a.p_reference, received: a.p_received }); return a.p_id;
        }
        case "audit_finding_page": if (profile.principal !== "auditor" && !can("audit.finding.approve")) throw Error("An active auditor seat is required."); if (!snapshot.projects.some(project => project.code === a.p_project)) throw Error("This project is not available to your seat."); return structuredClone(table("findings").filter(f => f.project === a.p_project));
        case "submit_audit_finding": if (profile.principal !== "auditor") throw Error("An active auditor seat is required."); if (!snapshot.projects.some(project => project.code === a.p_project)) throw Error("This project is not available to your seat."); return add("findings", { project: a.p_project, title: a.p_title, body: a.p_body, seat_holder: profile.name, initials: profile.name.split(" ").map(s => s[0]).slice(0, 2).join(""), approval_status: "pending" }).id;
        case "dashboard": {
          const headcount = new Map<string, number>();
          for (const person of snapshot.people.filter(person => person.status === "active" && sampleMatchesRegion(person, country))) {
            const division = person.principal === "it_admin" ? "COR" : person.id.includes("asset") ? "AMG" : "ENG";
            headcount.set(division, (headcount.get(division) || 0) + 1);
          }
          return {
            projects: snapshot.projects.filter(project => sampleMatchesRegion(project, country)).map(p => ({ ...p, health: !p.budget_ugx ? "unavailable" : p.actual_ugx / p.budget_ugx * 100 <= p.progress + 5 ? "green" : "amber" })),
            headcount: [...headcount].map(([division, people]) => ({ division, role_code: "Sample staff", people })),
            pending_on_me: snapshot.requests.filter(r => r.can_decide && r.status === "pending").length,
            my_open_checklists: table("runs").filter(r => r.owner_id === profile.id && r.status === "open").length,
            cash_state: "No opening statement balance is configured",
            ...(regional ? { scopes: { country: country ?? null, includes_unclassified: true, pending_on_me: 'workspace', my_open_checklists: 'workspace', cash_state: 'workspace' } } : {}),
          };
        }
        case 'assign_country': {
          if (profile.impersonation?.active) throw Error('Read-only while viewing as another user.');
          if (!sampleCountryCapabilities(profile).manage || snapshot.people.find(person => person.id === profile.id)?.status !== 'active') throw Error('Only a current Director or Admin can assign an operating country.');
          const next = sampleRegion(a.p_country) ?? null;
          if (!['project', 'record', 'financial', 'person'].includes(String(a.p_kind)) || typeof a.p_id !== 'string'
            || !Number.isInteger(a.p_version) || Number(a.p_version) < 1) throw Error('Choose a supported record and its current version.');
          let row: Row | undefined;
          const versionKey = a.p_kind === 'person' ? 'country_version' : 'version';
          if (a.p_kind === 'project') {
            const project = snapshot.projects.find(project => project.code === a.p_id);
            row = project as unknown as Row | undefined;
            if (row?.status === 'closed') throw Error('A closed project cannot change country.');
          } else if (a.p_kind === 'person') {
            if (a.p_id !== profile.id && !can('people.read')) throw Error('This person is not available to you.');
            row = snapshot.people.find(person => person.id === a.p_id) as Row | undefined;
          } else if (a.p_kind === 'financial') {
            row = table('financial').find(item => item.id === a.p_id && (curatedDemo || !String(item.id).startsWith('sample-financial-')));
            if (row && !(can('finance.read') || (['expense', 'requisition'].includes(String(row.kind)) && row.created_by === profile.id))) throw Error('This financial record is not available to you.');
            if (row && row.status !== 'draft') throw Error('Only a financial draft can change country.');
          } else {
            row = table('registers').find(item => item.id === a.p_id && !item.deleted_at && (curatedDemo || !String(item.id).startsWith('sample-register-')));
            if (row && !(can(registerPermission(row.module)) || (row.created_by === profile.id && !['benefits', 'recruitment', 'appraisals', 'contracts', 'suppliers'].includes(String(row.module))))) throw Error('This record is not available to you.');
          }
          if (!row) throw Error('This record is not available to you.');
          const version = Number(row[versionKey] ?? 1);
          if (version !== a.p_version) throw Error('This country assignment changed. Refresh before saving.');
          const before = sampleCountry(row);
          if (before !== next) {
            row.country_code = next;
            row[versionKey] = version + 1;
            log('country.assigned', `${String(a.p_kind)}:${a.p_id}`, { kind: a.p_kind, id: a.p_id, before, after: next, previous_version: version, version: version + 1 });
          }
          return { kind: a.p_kind, id: a.p_id, country_code: next, version: Number(row[versionKey] ?? 1) };
        }
        case "set_support_calendar": require("helpdesk.manage"); table("calendars").push({ division: a.p_division, calendar: a.p_calendar }); return "saved";
        case "assign_project_member": require("projects.manage"); return "assigned";
        case "project_thread": if (profile.principal === "auditor" || !snapshot.projects.some(p => p.code === a.p_project)) throw Error("This project discussion is not available to your profile."); return structuredClone(table("project_messages").filter(r => r.project === a.p_project && (curatedDemo || !String(r.id).startsWith("sample-project-message-"))));
        case "post_project_message": if (!snapshot.projects.some(p => p.code === a.p_project) || profile.principal === "auditor") throw Error("You cannot post to this project."); return add("project_messages", { project: a.p_project, body: a.p_body, author: profile.name }).id;
        case "timesheet_page": return structuredClone(table("timesheets").filter(row => row.person_id === profile.id && (curatedDemo || !String(row.id).startsWith("sample-timesheet-"))));
        case "save_timesheet": if (profile.principal !== "staff") throw Error("An active staff profile is required."); return add("timesheets", { starts: a.p_starts, ends: a.p_ends, lines: a.p_lines, person_id: profile.id, status: "draft" }).id;
        case "submit_timesheet": { const t = find("timesheets", a.p_id); if (t.status !== "draft") throw Error("This timesheet is not a draft."); t.status = "submitted"; t.approval_status = "pending"; return crypto.randomUUID(); }
        case "export_audit_archive": throw Error("No events older than twelve months are available in this synthetic walkthrough.");
        case "verify_audit_archive": throw Error("Archive verification requires a recorded database archive.");
        case "create_ticket": { const t = add("tickets", { title: a.p_title, description: a.p_description, category: a.p_category, status: "open", priority: 3, division: profile.divisions[0] || "COR" }); log("ticket.created", t.id); return t.id; }
        case "ticket_page": return structuredClone(table("tickets").filter(t => (curatedDemo || !String(t.id).startsWith("sample-ticket-")) && (can("helpdesk.manage") || t.created_by === profile.id) && (a.p_status === "all" || t.status === a.p_status)).slice(Number(a.p_offset || 0), Number(a.p_offset || 0) + 50));
        case "ticket_detail": { const ticket = find("tickets", a.p_id); if ((!curatedDemo && String(ticket.id).startsWith("sample-ticket-")) || (!can("helpdesk.manage") && ticket.created_by !== profile.id)) throw Error("This ticket is not available to your profile."); return structuredClone({ ticket, calendar: table("calendars").find(c => c.division === ticket.division && (curatedDemo || !String(c.id).startsWith("sample-calendar-")))?.calendar, messages: table("messages").filter(m => m.ticket_id === a.p_id), timeline: table("audit").filter(m => m.entity_id === a.p_id) }); }
        case "reply_ticket": { const t = find("tickets", a.p_id); if ((!curatedDemo && String(t.id).startsWith("sample-ticket-")) || (!can("helpdesk.manage") && t.created_by !== profile.id)) throw Error("This ticket is not available to your profile."); if (t.status === "closed") throw Error("This ticket is closed."); const m = add("messages", { ticket_id: a.p_id, body: a.p_body, actor: profile.name, at: new Date().toISOString() }); log("ticket.reply", t.id); return m.id; }
        case "update_ticket": { require("helpdesk.manage"); const t = find("tickets", a.p_id); if (t.version !== a.p_version) throw Error("This ticket changed. Refresh before saving."); Object.assign(t, { status: a.p_status, priority: a.p_priority, assigned_to: a.p_assigned, version: Number(t.version) + 1 }); log("ticket.updated", t.id); return t.version; }
        case "save_project": { require("projects.manage"); let p = snapshot.projects.find(p => p.code === a.p_code); if (!p) { p = { code: String(a.p_code), division: a.p_division as "ENG", title: String(a.p_title), budget_ugx: 0, actual_ugx: 0, progress: 0 }; Object.assign(p, { country_code: "UG", entity_id: "dreniak-limited" }); snapshot.projects.push(p); } Object.assign(p, { title: a.p_title, budget_ugx: a.p_budget, actual_ugx: a.p_actual, progress: a.p_progress, status: a.p_status, version: Number(a.p_version || 0) + 1 }); log("project.saved", p.code); return Number(a.p_version || 0) + 1; }
        case "project_detail": { const p = snapshot.projects.find(p => p.code === a.p_code); if (!p) throw Error("This project is not available."); return structuredClone({ project: { status: "active", version: 1, ...p, variance_ugx: p.budget_ugx - p.actual_ugx, health: !p.budget_ugx ? "unavailable" : p.actual_ugx / p.budget_ugx * 100 <= p.progress + 5 ? "green" : p.actual_ugx / p.budget_ugx * 100 <= p.progress + 15 ? "amber" : "red" }, milestones: table("milestones").filter(m => m.project === p.code && (curatedDemo || !String(m.id).startsWith("sample-milestone-"))), timeline: table("audit").filter(m => m.entity_id === p.code && (curatedDemo || !String(m.id).startsWith("sample-audit-"))) }); }
        case "save_milestone": { require("projects.manage"); const m = a.p_id ? find("milestones", a.p_id) : add("milestones", { project: a.p_project }); Object.assign(m, { title: a.p_title, due_on: a.p_due, published: a.p_published || false, completed_at: a.p_completed ? new Date().toISOString() : null }); log("project.milestone", a.p_project); return m.id; }
        case "people_workspace": { const target = a.p_person || profile.id; if (target !== profile.id) require("hr.manage"); const visible = (row: Row) => curatedDemo || !String(row.id).startsWith("sample-"); return structuredClone({ person: snapshot.people.find(p => p.id === target), contracts: table("contracts").filter(r => r.person_id === target && visible(r)), balances: Object.entries(table("leave").filter(r => r.person_id === target && visible(r)).reduce<Record<string, number>>((s, r) => { s[String(r.kind)] = (s[String(r.kind)] || 0) + Number(r.units); return s; }, {})).map(([kind, units]) => ({ kind, units })), leave_history: table("leave").filter(r => r.person_id === target && visible(r)), leave_calendar: [], attendance: table("attendance").filter(r => r.person_id === target && visible(r)) }); }
        case "add_contract": require("hr.manage"); return add("contracts", { person_id: a.p_person, title: a.p_title, starts: a.p_starts, ends: a.p_ends }).id;
        case "adjust_leave": require("hr.manage"); return add("leave", { person_id: a.p_person, kind: a.p_kind, units: a.p_units, reason: a.p_reason }).id;
        case "capture_attendance": { const old = table("attendance").find(r => r.client === a.p_client); return old?.id || add("attendance", { person_id: profile.id, client: a.p_client, kind: a.p_event, at: new Date().toISOString() }).id; }
        case "change_person_status": { require("people.manage"); const p = snapshot.people.find(p => p.id === a.p_person); if (!p || p.id === profile.id) throw Error("You cannot change this profile."); p.status = String(a.p_status); return p.status; }
        case "register_page": return can(registerPermission(a.p_module)) ? structuredClone(table("registers").filter(r => (curatedDemo || !String(r.id).startsWith("sample-register-")) && r.module === a.p_module && !r.deleted_at && sampleMatchesRegion(r, country) && String(r.title).toLowerCase().includes(String(a.p_search || "").toLowerCase())).slice(Number(a.p_offset || 0), Number(a.p_offset || 0) + 50)) : [];
        case "create_record": { require(registerPermission(a.p_module)); const r = add("registers", { module: a.p_module, title: a.p_title, division: a.p_division, data: a.p_data, expires_on: a.p_expires, status: "active", owner_id: profile.id }); log("record.created", r.id); return r.id; }
        case "record_detail": { const r = find("registers", a.p_id); require(registerPermission(r.module)); return structuredClone({ record: r, custody: table("custody").filter(c => c.asset === r.id), timeline: table("audit").filter(e => e.entity_id === r.id) }); }
        case "update_record": { const r = find("registers", a.p_id); require(registerPermission(r.module)); if (r.version !== a.p_version) throw Error("This record changed."); Object.assign(r, { title: a.p_title, data: a.p_data, status: a.p_status, expires_on: a.p_expires, version: Number(r.version) + 1 }); log("record.updated", r.id); return r.version; }
        case "assign_asset": require("registers.manage"); if (table("custody").some(r => r.asset === a.p_asset && !r.returned_at)) throw Error("This asset already has a custodian."); return add("custody", { asset: a.p_asset, person_id: a.p_person, assigned_at: new Date().toISOString() }).id;
        case "return_asset": require("registers.manage"); find("custody", a.p_id).returned_at = new Date().toISOString(); return "returned";
        case "checklist_workspace": return structuredClone({ templates: can("checklists.manage") ? table("templates").filter(r => curatedDemo || !String(r.id).startsWith("sample-template-")) : [], runs: table("runs").filter(r => (curatedDemo || !String(r.id).startsWith("sample-run-")) && (r.owner_id === profile.id || can("checklists.manage"))) });
        case "create_checklist_template": require("checklists.manage"); return add("templates", { title: a.p_title, division: a.p_division, kind: a.p_kind, items: a.p_items }).id;
        case "start_checklist": { require("checklists.manage"); const t = find("templates", a.p_template); return add("runs", { title: t.title, subject: a.p_subject, due_on: a.p_due, owner_id: a.p_owner, status: "open", items: (t.items as string[]).map(title => ({ title, done: false })) }).id; }
        case "check_checklist_item": { const r = find("runs", a.p_id); if (r.version !== a.p_version || r.status !== "open") throw Error("This checklist changed or is complete."); (r.items as Row[])[Number(a.p_index)].done = a.p_done; r.version = Number(r.version) + 1; return r.version; }
        case "complete_checklist": { const r = find("runs", a.p_id); if (r.version !== a.p_version || (r.items as Row[]).some(i => !i.done)) throw Error("Finish every task before completing this checklist."); r.status = "completed"; return "completed"; }
        case "notification_page": return structuredClone(table("notifications").filter(row => curatedDemo || !String(row.id).startsWith("sample-notification-")));
        case "read_notification": { const notification = table("notifications").find(row => row.id === a.p_id); if (!notification) return false; notification.read_at = new Date().toISOString(); return true; }
        case "verify_audit": if (!can("audit.read") && !can("ops.read")) throw Error("You cannot verify the audit chain."); return { ok: true, checked: curatedDemo ? table("audit").length : table("audit").filter(row => !String(row.id).startsWith("sample-audit-")).length, first_bad_seq: null };
        case "audit_page": require("audit.read"); return structuredClone(table("audit").filter(e => (curatedDemo || !String(e.id).startsWith("sample-audit-")) && Number(e.seq) > Number(a.p_after || 0)).reverse().slice(0, 50));
        case "financial_page": return structuredClone(table("financial").filter(row => (curatedDemo || !String(row.id).startsWith("sample-financial-")) && (can("finance.read") || row.created_by === profile.id) && sampleMatchesRegion(row, country)).slice(Number(a.p_offset || 0), Number(a.p_offset || 0) + 50));
        case "save_financial_record": { if (!["expense", "requisition"].includes(String(a.p_kind))) require("finance.manage"); const lines = a.p_lines as Row[]; const total = lines.reduce((n, l) => n + Number(l.quantity) * Number(l.unit_ugx), 0); if (total <= 0) throw Error("Enter an amount above zero."); const fields = { kind: a.p_kind, title: a.p_title, division: a.p_division, lines, total_ugx: total, status: "draft", document_id: a.p_document, supplier_id: a.p_supplier, project: a.p_project, due_on: a.p_due }; if (a.p_id) { const draft = find("financial", a.p_id); if (draft.version !== a.p_version || draft.status !== "draft") throw Error("This draft changed or is not editable."); Object.assign(draft, fields, { version: Number(draft.version) + 1 }); return draft.id; } return add("financial", fields).id; }
        case "submit_financial_record": { const r = find("financial", a.p_id); if (r.kind === "expense" && !r.document_id) throw Error("Attach a receipt document before submitting this claim."); r.status = "submitted"; r.approval_status = "pending"; return crypto.randomUUID(); }
        case "reopen_financial_record": throw Error("The synthetic claim has not been returned or withdrawn.");
        case "journal_page": return can("finance.read") ? structuredClone(table("journals").filter(row => curatedDemo || !String(row.id).startsWith("sample-journal-"))) : [];
        case "save_account": require("journal.post"); return add("accounts", { code: a.p_code, name: a.p_name }).id;
        case "post_journal": { require("journal.post"); const lines = a.p_lines as Row[]; if (lines.some(l => !table("accounts").some(c => c.code === l.account_code && (curatedDemo || !String(c.id).startsWith("sample-account-"))))) throw Error("Choose an active configured account."); if (lines.reduce((n, l) => n + Number(l.debit) - Number(l.credit), 0) !== 0) throw Error("Journal debits and credits must balance."); return add("journals", { division: a.p_division, date: a.p_date, number: a.p_number, description: a.p_description, lines }).id; }
        case "payroll_workspace": return { periods: can("payroll.read") ? structuredClone(table("periods").filter(row => curatedDemo || !String(row.id).startsWith("sample-payroll-"))) : [], lines: [], payslips: [] };
        case "health": if (!can("ops.read")) throw Error("Operations health is restricted to IT administrators."); return { backup_ok: true, keepalive_ok: true, restore_drill_ok: false, meters: [{ kind: "database", ratio: 0.42, stale: false, critical: false, warning: false }, { kind: "private storage", ratio: 0.28, stale: false, critical: false, warning: false }, { kind: "monthly budget", ratio: 0.61, stale: false, critical: false, warning: true }] };
        case "create_payroll_period": require("payroll.prepare"); return add("periods", { title: a.p_title, starts: a.p_starts, ends: a.p_ends, division: a.p_division, status: "preparing" }).id;
        case "save_payroll_line": throw Error("No verified PAYE table is configured in this synthetic walkthrough. No payroll was calculated.");
        case "submit_payroll_period": throw Error("Add payroll inputs before review.");
        case "lock_payroll_period": throw Error("HR and department review must both be approved.");
        default: throw Error("This action is not available in the walkthrough.");
      }
    },
  };
}
