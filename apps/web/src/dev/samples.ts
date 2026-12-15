// Never imported in a production build. Synthetic, in-memory walkthrough only.
import type {
  DocumentRow,
  Backend,
  Snapshot,
  Division,
  Profile,
  RequestDetail,
} from "../data";
import { createWorkflowSamples } from "./workflows";
import { createClientSamples } from './client-samples';
import { createDeliverySamples } from './delivery-samples';
import { createCountrySamples, sampleCountry, sampleMatchesRegion, sampleRegion } from './country-samples';
import type { CountryCode } from '../country';
export const marker = "__XELRA_DEV_SWITCHER__";
const defaultProfile: Profile = {
  id: "dev-director",
  name: "Sample Director",
  principal: "staff",
  permissions: [
    "view.combined",
    "projects.read",
    "documents.read",
    "documents.create",
    "documents.manage",
    "documents.release",
    "people.read",
    "records.read",
    "records.create",
    "approvals.read",
    "payroll.read",
    "expense.depthead",
    "projects.manage", "hr.manage", "people.manage", "checklists.manage",
    "registers.manage", "suppliers.manage", "helpdesk.manage", "audit.read",
    "finance.read", "finance.manage",
  ],
  divisions: ["ENG", "AMG"],
};
const sampleProjects = [
  {
    code: "P014",
    title: "Kampala infrastructure survey",
    division: "ENG" as Division,
    budget_ugx: 24000000,
    actual_ugx: 8500000,
    progress: 40,
  },
  {
    code: "P022",
    title: "Lakeside property assessment",
    division: "AMG" as Division,
    budget_ugx: 12000000,
    actual_ugx: 4000000,
    progress: 50,
  },
];

const documentSeed: [string, string, string, string, string, number, boolean][] = [
  // doc_no, title, division, project, status, days ago, has file
  ["DRN-ENG-P014-RPT-0001-R00", "Kampala survey report", "ENG", "P014", "draft", 2, false],
  ["DRN-ENG-P014-DWG-0003-R02", "Northern bypass culvert, general arrangement", "ENG", "P014", "released", 6, true],
  ["DRN-ENG-P014-MIN-0002-R00", "Site meeting minutes, 21 November", "ENG", "P014", "released", 11, true],
  ["DRN-ENG-P014-VAR-0001-R00", "Variation order, drainage realignment", "ENG", "P014", "in_review", 3, true],
  ["DRN-ENG-P031-CRT-0001-R00", "Concrete cube test certificate", "ENG", "P031", "released", 18, true],
  ["DRN-AMG-P022-RPT-0004-R01", "Lakeside condition assessment", "AMG", "P022", "released", 5, true],
  ["DRN-AMG-P022-PHO-0002-R00", "Lakeside survey photo set", "AMG", "P022", "released", 9, true],
  ["DRN-AMG-P022-QTN-0001-R00", "Valuation services quotation", "AMG", "P022", "in_review", 1, true],
  ["DRN-AMG-P027-RPT-0001-R00", "Portfolio valuation, quarter four", "AMG", "P027", "draft", 1, false],
  ["DRN-COR-CORP-POL-0001-R03", "Leave and attendance policy", "COR", "CORP", "released", 40, true],
  ["DRN-COR-CORP-POL-0002-R01", "Health, safety and environment policy", "COR", "CORP", "released", 64, true],
  ["DRN-COR-CORP-POL-0003-R00", "Data protection policy", "COR", "CORP", "released", 21, true],
  ["DRN-COR-CORP-FRM-0001-R00", "Expense claim form", "COR", "CORP", "released", 30, true],
  ["DRN-COR-CORP-MIN-0004-R00", "Management meeting minutes, November", "COR", "CORP", "draft", 4, false],
];
function sampleDocuments(profile: Profile): DocumentRow[] {
  const readsAll = profile.permissions.includes("documents.read");
  const divisionsSeen = profile.permissions.includes("view.combined") ? ["ENG", "AMG", "COR"] : profile.divisions;
  return documentSeed
    .filter(([no, , division, , status]) =>
      (readsAll && divisionsSeen.includes(division)) ||
      (profile.principal === "staff" && status === "released" && no.split("-")[3] === "POL"))
    .map(([doc_no, title, division, project, status, days, file], index) => {
      const policyOnly = !(readsAll && divisionsSeen.includes(division));
      return {
        id: `sample-document-${index + 1}`,
        doc_no, title, division: division as Division, project, status,
        revision: Number(doc_no.slice(-2)),
        doc_type: doc_no.split("-")[3],
        created_at: new Date(Date.now() - days * 86400000).toISOString(),
        can_manage: !policyOnly && profile.permissions.includes("documents.manage"),
        can_release: !policyOnly && profile.permissions.includes("documents.release"),
        has_file: file,
      };
    });
}

export function createSampleBackend(profile: Profile): Backend {
  const curatedDemo = profile.id.startsWith("dev-") || ["test-showcase", "test-it", "test-auditor"].includes(profile.id);
  const financeApproval = profile.permissions.includes("expense.approve.fm");
  const canDecide = profile.permissions.some((p) =>
    [
      "expense.approve.central",
      "expense.depthead",
      "expense.approve.fm",
      "generic.approve",
    ].includes(p),
  );
  const state: Snapshot = {
    profile,
    requests: profile.principal === "staff"
      ? [
          {
            id: financeApproval ? "sample-finance-expense" : "sample-expense",
            kind: canDecide ? "expense" : "leave",
            division: profile.divisions.includes("ENG") ? "ENG" : "COR",
            requester: canDecide ? "sample-engineer" : profile.id,
            requester_name: canDecide ? "Sample Engineer" : profile.name,
            amount_ugx: canDecide ? (financeApproval ? 180000 : 6500000) : undefined,
            payload: { title: !canDecide ? "Annual leave · 14–15 December" : financeApproval ? "Field transport · P014" : "Roofing materials · P014" },
            status: "pending",
            current_step: financeApproval ? 1 : canDecide ? 2 : 1,
            steps: 2,
            can_decide: canDecide,
            waiting_on: canDecide
              ? profile.name
              : "Sample Engineering Director",
            created_at: "2026-11-25T09:00:00Z",
          },
        ]
      : [],
    projects: profile.permissions.includes("projects.read")
      ? structuredClone(sampleProjects.filter(
          (p) =>
            profile.permissions.includes("view.combined") ||
            profile.divisions.includes(p.division),
        ))
      : (profile.principal === "auditor" && curatedDemo) || profile.principal === 'client'
        ? structuredClone(sampleProjects.filter(project => project.code === "P014"))
        : [],
    documents: sampleDocuments(profile),
    people: [
      {
        id: profile.id,
        full_name: profile.name,
        principal: profile.principal,
        status: "active",
      },
      ...(curatedDemo ? [
        { id: "sample-engineer", full_name: "Sample Engineer", principal: "staff", status: "active" },
        { id: "sample-surveyor", full_name: "Sample Surveyor", principal: "staff", status: "active" },
        { id: "sample-asset-manager", full_name: "Sample Asset Manager", principal: "staff", status: "active" },
        { id: "sample-finance-manager", full_name: "Sample Finance Manager", principal: "staff", status: "active" },
        { id: "sample-it-support", full_name: "Sample IT Support", principal: "it_admin", status: "active" },
      ] : []),
    ],
    records: [],
  };
  for (const project of state.projects) Object.assign(project, { country_code: 'UG', entity_id: 'dreniak-limited', version: 1 });
  for (const person of state.people) Object.assign(person, { country_code: 'UG', entity_id: 'dreniak-limited', country_version: 1 });
  const details = new Map<string, Pick<RequestDetail, "steps" | "timeline">>();
  let sequence = 0;
  for (const request of state.requests)
    details.set(request.id, {
      steps: [
        {
          number: 1,
          type: request.kind === "leave" ? "manager" : "perm",
          permission: request.kind === "leave" ? null : "expense.approve.fm",
          status: request.kind === "leave" || financeApproval ? "waiting" : "approved",
          decided_by: request.kind === "leave" || financeApproval ? null : "Sample Finance Manager",
          decided_at: request.kind === "leave" || financeApproval ? null : request.created_at,
          comment: request.kind === "leave" || financeApproval ? null : "Supplier quote reviewed.",
        },
        {
          number: 2,
          type: "perm",
          permission: request.kind === "leave" ? "leave.approve" : "expense.approve.central",
          status: "waiting",
          decided_by: null,
          decided_at: null,
          comment: null,
        },
      ],
      timeline: [
        {
          seq: ++sequence,
          at: request.created_at,
          actor: request.requester_name,
          action: "approval.submit",
          step: null,
          result: null,
          reason: null,
        },
        {
          seq: ++sequence,
          at: request.created_at,
          actor: request.kind === "leave" || financeApproval ? request.requester_name : "Sample Finance Manager",
          action: request.kind === "leave" || financeApproval ? "approval.route" : "approval.decide",
          step: request.kind === "leave" || financeApproval ? null : 1,
          result: request.kind === "leave" || financeApproval ? "pending" : "approved",
          reason: request.kind === "leave" || financeApproval ? null : "Supplier quote reviewed.",
        },
      ],
    });
  const reports = new Map<string, string>();
  if (curatedDemo && profile.principal === "staff" && state.projects.some(project => project.code === "P014")) {
    const reportId = `sample-field-report-${profile.id}`;
    reports.set(reportId, JSON.stringify({
      p_client: reportId,
      p_project: "P014",
      p_captured: new Date(Date.now() - 86400000).toISOString(),
      p_body: { note: "Synthetic site note: confirm drainage levels before the next concrete pour." },
    }));
  }
  const workflows = createWorkflowSamples(profile, state);
  const clients = createClientSamples(profile, state, workflows);
  const delivery = createDeliverySamples(profile, state);
  const countries = createCountrySamples(profile, state, workflows.audit);
  const regionalDocuments = (country?: CountryCode) => state.documents.map(document => ({ ...document,
    country_code: sampleCountry(state.projects.find(project => project.code === document.project) ?? {}),
  })).filter(document => sampleMatchesRegion(document, country));
  const regionalSnapshot = (country?: CountryCode) => ({
    projects: state.projects.filter(project => sampleMatchesRegion(project, country)).slice(0, 50),
    documents: regionalDocuments(country).slice(0, 50),
    people: state.people.filter(person => sampleMatchesRegion(person, country)).slice(0, 50),
    records: state.records.filter(record => sampleMatchesRegion(record, country)).slice(0, 50),
  });
  const revisionParents = new Map<string, string>();
  const documentEvents = new Map<string, { at: string; actor: string; action: string }[]>();
  const logDocument = (id: string, action: string) => documentEvents.set(id, [...(documentEvents.get(id) || []), { at: new Date().toISOString(), actor: profile.name, action }]);
  const documentComments: Record<string, unknown>[] = [];
  return {
    localFiles: true,
    async load(country?: CountryCode) {
      sampleRegion(country);
      return structuredClone({ ...state, ...regionalSnapshot(country), country: countries.workspace(), region: country });
    },
    async signOut() {},
    async rpc(name, args) {
      if (name === 'workspace_search' && profile.permissions.includes('projects.manage')) {
        const matches = await delivery.rpc(name, args) as { id: string; kind: string; label: string; link: string }[];
        if (String(args.p_query || '').trim().length < 2) return matches;
        const found = await clients.rpc('client_portfolio', { p_search: args.p_query, p_country: args.p_country }) as { items: { id: string; name: string }[] };
        return [...matches, ...found.items.slice(0,20).map(client => ({ id: `client:${client.id}`, kind: 'Clients', label: client.name, link: `/projects?view=clients&client=${client.id}` }))];
      }
      if (name === 'client_project_page') { const offset = Number(args.p_offset || 0); return structuredClone({ items: state.projects.slice(offset, offset + 50).map(({ code, title, division, progress, country_code }) => ({ code, title, division, progress, country_code })), has_more: state.projects.length > offset + 50 }); }
      if (name === 'request_evidence') return [];
      if (delivery.has(name)) return delivery.rpc(name, args);
      if (clients.has(name)) return clients.rpc(name, args);
      if (['set_document_audience', 'document_comments', 'add_document_comment'].includes(name)) {
        const doc = state.documents.find(d => d.id === args.p_id);
        if (!doc) throw Error('This document is not available.');
        if (name === 'document_comments') return structuredClone(documentComments.filter(c => c.document === doc.id && (profile.principal === 'staff' || c.audience === 'shared')).slice(Number(args.p_offset || 0), Number(args.p_offset || 0) + 50));
        if (profile.impersonation?.active) throw Error('Read-only while viewing as another user.');
        if (name === 'set_document_audience') {
          if (!profile.permissions.includes('documents.release')) throw Error('Only an authorised document releaser can change the audience.');
          if ((doc.audience_version || 1) !== args.p_version) throw Error('The document audience changed. Refresh before saving.');
          if (args.p_shared && (doc.status !== 'released' || !doc.project)) throw Error('Release a project document before sharing it.');
          doc.external_shared = Boolean(args.p_shared); doc.audience_version = (doc.audience_version || 1) + 1;
          logDocument(doc.id, doc.external_shared ? 'document.shared' : 'document.sharing_revoked'); return doc.audience_version;
        }
        if (!String(args.p_body || '').trim() || String(args.p_body).length > 4000 || (args.p_audience === 'shared' && !doc.external_shared)) throw Error('Choose an available audience and a comment of 1 to 4000 characters.');
        if (!documentComments.some(c => c.id === args.p_comment)) documentComments.unshift({ id: args.p_comment, document: doc.id, body: args.p_body, page_number: args.p_page, audience: args.p_audience, author: profile.name, created_at: new Date().toISOString() });
        return args.p_comment;
      }
      if (countries.has(name)) return countries.rpc(name, args);
      if (name === 'regional_snapshot') return structuredClone(regionalSnapshot(sampleRegion(args.p_country)));
      if (name === "field_report_page") {
        const rows = [...reports.values()].map(value => {
          const row = JSON.parse(value) as { p_client: string; p_project: string; p_captured: string; p_body: { note: string; attachments?: { id: string; name: string; size: number; sha256: string }[] } };
          return { id: row.p_client, project: row.p_project, captured_at: row.p_captured, note: row.p_body.note, photos: row.p_body.attachments || [] };
        }).reverse();
        const offset = Number(args.p_offset || 0);
        return { items: rows.slice(offset, offset + 50), has_more: rows.length > offset + 50 };
      }
      if (["document_library", "document_facets", "regional_document_library", "regional_document_facets"].includes(name)) {
        const documents = regionalDocuments(name.startsWith('regional_') ? sampleRegion(args.p_country) : undefined);
        const typeOf = (d: DocumentRow) => d.doc_no.split("-")[3];
        const corporate = (d: DocumentRow) => !d.project || d.project === "CORP";
        if (name.endsWith("document_facets")) {
          const count = (key: (d: DocumentRow) => string) => documents.reduce<Record<string, number>>((all, d) => ({ ...all, [key(d)]: (all[key(d)] || 0) + 1 }), {});
          const projects = [...new Set(documents.filter(d => !corporate(d)).map(d => d.project))].sort()
            .map(code => ({ code, division: documents.find(d => d.project === code)!.division, count: documents.filter(d => d.project === code).length }));
          return structuredClone({ total: documents.length, divisions: count(d => d.division), types: count(typeOf), projects, awaiting_review: documents.filter(d => d.status === "in_review").length });
        }
        const search = String(args.p_search || "").toLowerCase();
        const rows = documents.filter(d => (!args.p_division || d.division === args.p_division)
          && (!args.p_status || args.p_status === "all" || d.status === args.p_status)
          && (!args.p_type || typeOf(d) === args.p_type)
          && (!args.p_project || (args.p_project === "CORP" ? corporate(d) : args.p_project === "ANY" ? !corporate(d) : d.project === args.p_project))
          && `${d.doc_no} ${d.title}`.toLowerCase().includes(search));
        const offset = Number(args.p_offset || 0);
        return structuredClone({ items: rows.slice(offset, offset + 50).map(d => ({ ...d, doc_type: typeOf(d) })), has_more: rows.length > offset + 50 });
      }
      if (name === "document_page") {
        const search = String(args.p_search || "").toLowerCase();
        const rows = state.documents.filter(d => (!args.p_division || d.division === args.p_division)
          && (!args.p_status || args.p_status === "all" || d.status === args.p_status)
          && `${d.doc_no} ${d.title}`.toLowerCase().includes(search));
        const offset = Number(args.p_offset || 0);
        return structuredClone({ items: rows.slice(offset, offset + 50), has_more: rows.length > offset + 50 });
      }
      if (workflows.has(name)) return workflows.rpc(name, args);
      if (["document_detail", "acknowledge_document", "return_document"].includes(name)) {
        const document = state.documents.find(d => d.id === args.p_id);
        if (!document) throw Error("This document is not available.");
        if (name === "document_detail") return structuredClone({ document, timeline: documentEvents.get(document.id) || [] });
        if (name === "acknowledge_document") {
          if (document.status !== "released" || !String(args.p_name || "").trim()) throw Error("A released document and your typed name are required.");
          logDocument(document.id, "document.acknowledged"); return "acknowledged";
        }
        if (!profile.permissions.includes("documents.release") || document.status !== "in_review" || !String(args.p_reason || "").trim()) throw Error("A document in review and a reason are required.");
        document.status = "draft"; logDocument(document.id, "document.changes_requested"); return "draft";
      }
      if (name === "submit_request") {
        if (profile.principal !== "staff")
          throw Error(
            "Only staff profiles can submit requests in this walkthrough.",
          );
        const id = crypto.randomUUID();
        state.requests.unshift({
          id,
          kind: String(args.p_kind),
          division: args.p_division as Division,
          requester: profile.id,
          requester_name: profile.name,
          amount_ugx: Number(args.p_amount) || undefined,
          payload: args.p_payload as { title: string },
          status: "pending",
          current_step: 1,
          steps: 2,
          can_decide: false,
          waiting_on: "Another authorised approver",
          created_at: new Date().toISOString(),
          orphaned: true,
        });
        const request = state.requests[0];
        request.waiting_on = "Nobody currently available";
        details.set(id, {
          steps: [1, 2].map((number) => ({
            number,
            type: number === 1 ? "manager" : "perm",
            permission: number === 1 ? null : "leave.approve",
            status: "waiting",
            decided_by: null,
            decided_at: null,
            comment: null,
          })),
          timeline: [
            {
              seq: ++sequence,
              at: request.created_at,
              actor: profile.name,
              action: "approval.submit",
              step: null,
              result: null,
              reason: null,
            },
          ],
        });
        return id;
      }
      if (name === "decide_request") {
        const r = state.requests.find((r) => r.id === args.p_id);
        if (!r?.can_decide || r.status !== "pending")
          throw Error("Someone else needs to decide this request.");
        if (!args.p_approve && !String(args.p_comment || "").trim())
          throw Error("Tell the requester what to change.");
        r.status = args.p_approve ? "approved" : "rejected";
        r.can_decide = false;
        r.waiting_on = "Complete";
        r.orphaned = false;
        const d = details.get(r.id)!;
        const step = d.steps.find((s) => s.number === r.current_step)!;
        step.status = r.status;
        step.decided_by = profile.name;
        step.decided_at = new Date().toISOString();
        step.comment = args.p_comment ? String(args.p_comment) : null;
        d.timeline.push({
          seq: ++sequence,
          at: step.decided_at,
          actor: profile.name,
          action: "approval.decide",
          step: step.number,
          result: r.status,
          reason: step.comment,
        });
        return r.status;
      }
      if (name === "withdraw_request") {
        const r = state.requests.find((r) => r.id === args.p_id);
        if (!r || r.requester !== profile.id)
          throw Error("You cannot withdraw this request.");
        if (r.status !== "pending")
          throw Error("This request is no longer open.");
        r.status = "cancelled";
        r.can_decide = false;
        r.orphaned = false;
        r.waiting_on = "Complete";
        const d = details.get(r.id)!;
        for (const step of d.steps)
          if (step.status === "waiting") step.status = "skipped";
        d.timeline.push({
          seq: ++sequence,
          at: new Date().toISOString(),
          actor: profile.name,
          action: "approval.cancel",
          step: r.current_step,
          result: "cancelled",
          reason: args.p_reason ? String(args.p_reason) : null,
        });
        return r.status;
      }
      if (name === "request_page") {
        const rows = state.requests.filter(
          (r) =>
            (!args.p_division || r.division === args.p_division) &&
            (!args.p_status ||
              args.p_status === "all" ||
              r.status === args.p_status) &&
            (!args.p_view ||
              args.p_view === "all" ||
              (args.p_view === "mine" && r.requester === profile.id) ||
              (args.p_view === "waiting" && r.can_decide) ||
              (args.p_view === "stuck" &&
                r.orphaned &&
                r.status === "pending")),
        );
        const offset = Number(args.p_offset) || 0;
        return structuredClone({
          items: rows.slice(offset, offset + 50),
          has_more: rows.length > offset + 50,
          offset,
        });
      }
      if (name === "request_detail") {
        const r = state.requests.find((r) => r.id === args.p_id);
        if (!r) throw Error("This request is not available to you.");
        return structuredClone({
          request: {
            ...r,
            can_withdraw: r.requester === profile.id && r.status === "pending",
          },
          ...details.get(r.id),
        });
      }
      if (name === "approval_attention")
        return {
          orphaned_count: state.requests.filter(
            (r) =>
              r.orphaned &&
              r.status === "pending" &&
              (!args.p_division || r.division === args.p_division),
          ).length,
          technical_only: profile.permissions.includes("ops.read"),
        };
      if (
        [
          "attach_document",
          "submit_document",
          "release_document",
          "create_document_revision",
          "withdraw_document",
        ].includes(name)
      ) {
        const document = state.documents.find(
          (item) => item.id === args.p_id,
        );
        if (!document) throw Error("This document is not available.");
        if (name === "attach_document") {
          if (!profile.permissions.includes("documents.manage"))
            throw Error("You cannot attach a file to this document.");
          document.has_file = true;
          logDocument(document.id, "document.attached");
          return "attached";
        }
        if (name === "submit_document") {
          if (document.status !== "draft" || !document.has_file)
            throw Error("Attach the file before submitting it.");
          document.status = "in_review";
          logDocument(document.id, "document.submit");
          return "in_review";
        }
        if (name === "release_document") {
          if (!profile.permissions.includes("documents.release"))
            throw Error("You cannot release this document.");
          if (document.status !== "in_review")
            throw Error("Only documents in review can be released.");
          document.status = "released";
          logDocument(document.id, "document.release");
          const parent = state.documents.find(d => d.id === revisionParents.get(document.id));
          if (parent) parent.status = "superseded";
          return "released";
        }
        if (name === "create_document_revision") {
          if (!profile.permissions.includes("documents.manage"))
            throw Error("You cannot create revisions for this document.");
          if (document.status !== "released")
            throw Error("Only released documents can receive revisions.");
          const revision = document.revision + 1;
          const revisionId = crypto.randomUUID();
          revisionParents.set(revisionId, document.id);
          logDocument(revisionId, "document.revision");
          state.documents.unshift({
            id: revisionId,
            doc_no: document.doc_no.replace(
              /R\d{2}$/,
              `R${String(revision).padStart(2, "0")}`,
            ),
            title: args.p_title
              ? String(args.p_title)
              : document.title,
            division: document.division,
            project: document.project,
            revision,
            status: "draft",
            can_manage: true,
            can_release: profile.permissions.includes("documents.release"),
            has_file: false,
          });
          return revisionId;
        }
        if (document.status === "released")
          throw Error("Only draft or in-review documents can be withdrawn.");
        document.status = "withdrawn";
        return "withdrawn";
      }
      if (name === "create_document") {
        if (!profile.permissions.includes("documents.create"))
          throw Error("You cannot create documents in this walkthrough.");
        const id = crypto.randomUUID();
        const division = args.p_division as Division;
        const project = args.p_project ? String(args.p_project) : "CORP";
        state.documents.unshift({
          id,
          doc_no: `DRN-${division}-${project}-${String(args.p_type)}-${String(state.documents.length + 1).padStart(4, "0")}-R00`,
          title: String(args.p_title),
          division,
          project,
          revision: 0,
          status: "draft",
          can_manage: profile.permissions.includes("documents.manage"),
          can_release: profile.permissions.includes("documents.release"),
          has_file: false,
          doc_type: String(args.p_type),
          created_at: new Date().toISOString(),
        });
        return id;
      }
      if (name === "create_record") {
        if (!profile.permissions.includes("records.create"))
          throw Error(
            "This profile cannot create register entries in the walkthrough.",
          );
        const id = crypto.randomUUID();
        state.records.unshift({
          id,
          module: String(args.p_module),
          title: String(args.p_title),
          division: args.p_division as Division,
          status: "active",
          data: args.p_data as { description: string },
        });
        return id;
      }
      if (name === "sync_field_report") {
        const id = String(args.p_client),
          value = JSON.stringify(args);
        if (reports.has(id) && reports.get(id) !== value)
          throw Error("Conflicting report.");
        const duplicate = reports.has(id);
        reports.set(id, value);
        return duplicate ? "duplicate" : "created";
      }
      if (name === "health" && profile.permissions.includes("ops.read"))
        return {
          backup_ok: true,
          keepalive_ok: true,
          restore_drill_ok: true,
          meters: [],
        };
      throw Error("This action is not available in the walkthrough.");
    },
  };
}

