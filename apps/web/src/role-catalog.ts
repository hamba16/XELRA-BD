/**
 * Read-only reference material. This catalogue never supplies an auth profile,
 * permission check, database seed or development sign-in. Database RLS remains
 * authoritative; permission bundles are checked against every migration in tests.
 */
export type ReferenceDivision = "ENG" | "AMG" | "COR";
export type ReferencePrincipal =
  | "staff"
  | "client"
  | "contractor"
  | "auditor"
  | "it_admin"
  | "unassigned";
export type SeededRoleCode =
  | "central_director"
  | "director_eng"
  | "staff"
  | "finance_manager"
  | "finance_officer"
  | "hr_lead"
  | "it_admin"
  | "platform_support"
  | "client"
  | "contractor"
  | "auditor";

export interface RolePermission {
  readonly code: string;
  readonly scope: "own" | "division" | "all";
  readonly source: string;
}
export interface SampleAssignment {
  readonly title: string;
  readonly division: ReferenceDivision;
  readonly roleCodes: readonly SeededRoleCode[];
  readonly context: string;
}
export interface SampleDocument {
  readonly title: string;
  readonly kind: string;
  readonly status: "draft" | "in_review" | "released" | "planned";
  readonly visibility: string;
}
export interface SampleMetric {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
}
export interface SampleWorkspace {
  readonly label: string;
  readonly assignments: readonly SampleAssignment[];
  readonly documents: readonly SampleDocument[];
  readonly metrics: readonly SampleMetric[];
}
interface ReferenceDetails {
  readonly name: string;
  /** An example principal and assignment divisions, not a role constraint. */
  readonly principal: ReferencePrincipal;
  readonly divisions: readonly ReferenceDivision[];
  readonly purpose: string;
  readonly responsibilities: readonly string[];
  readonly roleCodes: readonly SeededRoleCode[];
  readonly permissions: readonly RolePermission[];
  readonly capabilityNotes: readonly string[];
  readonly implementationBoundary: string;
  readonly sampleWorkspace: SampleWorkspace;
}
export interface RoleDefinition extends ReferenceDetails {
  readonly kind: "implemented";
  readonly code: SeededRoleCode;
}
export interface RolePersona extends ReferenceDetails {
  readonly kind: "composed" | "planned";
  readonly code: string;
}
export type ReferenceProfile = RoleDefinition | RolePersona;

export const roleCatalogueNotice =
  "Sample workspaces are read-only reference material, not accounts, assignments or live records. Principal and division labels illustrate an assignment; roles do not establish an identity. Current people, assignments, grants, project membership, expiry and database policies decide actual access.";

export const roleCatalogueSources = [
  "files/XELRA_Blueprint.md: sections 5.1, 5.5–5.7 and 6",
  "supabase/migrations: seeded role and permission bundles through 20261207220000",
  "docs/IMPLEMENTATION.md: module implementation and acceptance boundaries",
  "docs/decisions/2026-12-05-vercel-only.md: local development profiles",
] as const;

const spine = "supabase/migrations/20261126065522_enhanced_spine.sql";
const documents = "supabase/migrations/20261126213000_document_lifecycle.sql";
const workflows = "supabase/migrations/20261127015005_application_workflows.sql";
const people = "supabase/migrations/20261127015400_people_registers_checklists.sql";
const finance = "supabase/migrations/20261127015725_finance_workflows.sql";
const verification = "supabase/migrations/20261127070126_workflow_verification_hardening.sql";
const files = "supabase/migrations/20261128134020_private_file_delivery.sql";
const support = "supabase/migrations/20261207220000_view_as_impersonation.sql";

function permissions(
  scope: RolePermission["scope"],
  source: string,
  codes: readonly string[],
): readonly RolePermission[] {
  return codes.map((code) => ({ code, scope, source }));
}

const permissionBundles: Readonly<Record<SeededRoleCode, readonly RolePermission[]>> = {
  central_director: [
    ...permissions("all", spine, [
      "projects.read", "documents.read", "people.read", "approvals.read",
      "view.combined", "leave.read", "leave.approve", "expense.approve.central",
      "expense.depthead", "generic.approve", "records.read", "records.create",
      "audit.read", "consent.approve", "rbac.grant",
    ]),
    ...permissions("all", documents, ["documents.create", "documents.manage", "documents.release"]),
    ...permissions("all", workflows, ["projects.manage", "helpdesk.manage", "records.manage", "people.manage", "checklists.manage"]),
    ...permissions("all", people, ["hr.read", "hr.manage", "registers.manage"]),
    ...permissions("all", finance, ["finance.read", "finance.manage", "suppliers.manage", "payroll.approve.department"]),
    ...permissions("all", verification, ["audit.finding.approve"]),
    ...permissions("all", files, ["fieldreports.read"]),
  ],
  director_eng: [
    ...permissions("division", spine, ["projects.read", "documents.read", "approvals.read", "leave.read", "leave.approve", "expense.depthead"]),
    ...permissions("division", documents, ["documents.create", "documents.manage", "documents.release"]),
    ...permissions("division", workflows, ["projects.manage"]),
    ...permissions("division", finance, ["payroll.approve.department"]),
    ...permissions("division", verification, ["audit.finding.approve"]),
    ...permissions("division", files, ["fieldreports.read"]),
  ],
  staff: [
    ...permissions("own", spine, ["leave.read"]),
    ...permissions("own", documents, ["documents.create"]),
    ...permissions("own", people, ["hr.read", "checklists.read"]),
  ],
  finance_manager: [
    ...permissions("all", spine, ["pay.read", "payroll.read", "expense.approve.fm", "records.read", "records.create"]),
    ...permissions("all", workflows, ["records.manage"]),
    ...permissions("all", people, ["suppliers.manage"]),
    ...permissions("all", finance, ["finance.read", "finance.manage", "journal.post", "payroll.prepare"]),
  ],
  finance_officer: [
    ...permissions("all", spine, ["expense.review"]),
    ...permissions("all", finance, ["finance.read", "finance.manage"]),
  ],
  hr_lead: [
    ...permissions("all", people, ["people.read", "people.manage", "hr.read", "hr.manage", "leave.approve", "checklists.manage"]),
    ...permissions("all", finance, ["payroll.approve.hr"]),
  ],
  it_admin: [
    ...permissions("all", spine, ["rbac.grant", "attendance.export", "ops.read"]),
    ...permissions("all", workflows, ["helpdesk.manage"]),
  ],
  platform_support: permissions("all", support, ["impersonation.start", "impersonation.end", "impersonation.status"]),
  client: [],
  contractor: [],
  auditor: [],
};

function sampleWorkspace(
  name: string,
  division: ReferenceDivision,
  roleCodes: readonly SeededRoleCode[],
  context: string,
  examples: readonly SampleDocument[],
): SampleWorkspace {
  return {
    label: `Sample ${name}`,
    assignments: [{ title: `Sample ${name} assignment`, division, roleCodes, context }],
    documents: examples,
    metrics: [
      { label: "Sample documents", value: String(examples.length), detail: "Illustrative outlines only; no stored files." },
      { label: "Reference role bundles", value: String(roleCodes.length), detail: "Existing role codes used to explain this workspace." },
      { label: "Connected accounts", value: "0", detail: "This reference workspace has no identity or live connection." },
    ],
  };
}

function document(
  title: string,
  kind: string,
  status: SampleDocument["status"],
  visibility: string,
): SampleDocument {
  return { title: `Sample ${title}`, kind, status, visibility };
}

type RoleInput = Omit<RoleDefinition, "kind" | "permissions" | "roleCodes" | "sampleWorkspace"> & {
  readonly assignmentContext: string;
  readonly documents: readonly SampleDocument[];
};

function role(input: RoleInput): RoleDefinition {
  const { assignmentContext, documents: examples, ...details } = input;
  return {
    ...details,
    kind: "implemented",
    roleCodes: [input.code],
    permissions: permissionBundles[input.code],
    sampleWorkspace: sampleWorkspace(input.name, input.divisions[0], [input.code], assignmentContext, examples),
  };
}

export const roleDefinitions: readonly RoleDefinition[] = [
  role({
    code: "central_director", name: "Central Director", principal: "staff", divisions: ["COR", "ENG", "AMG"],
    purpose: "Coordinate both divisions, oversee Asset Management and decide cross-company work.",
    responsibilities: ["Review project health and pending approvals.", "Review access consent and controlled document release.", "Oversee people, finance registers and audit findings."],
    capabilityNotes: ["The seeded bundle uses all-division scope and includes the combined lens.", "Approvals still require current eligibility, separation of duties and a pending step."],
    implementationBoundary: "The seeded role exists. Cross-module overview and hosted business acceptance remain partial; payroll preparation and journal posting are separate Finance Manager permissions.",
    assignmentContext: "A Corporate assignment illustrates a role whose seeded permissions span divisions, including the Asset Management Director remit within this same Central Director profile. No second account, new role, real appointment or consent is created.",
    documents: [document("division review brief", "Management report", "draft", "Illustrative cross-division management material."), document("access consent record", "Access consent", "in_review", "A real grant requires a bound approved consent and database checks.")],
  }),
  role({
    code: "director_eng", name: "Engineering Director", principal: "staff", divisions: ["ENG"],
    purpose: "Oversee Engineering delivery and decisions within the assigned division.",
    responsibilities: ["Review Engineering project progress and field evidence.", "Decide eligible leave, expense and department payroll steps.", "Manage and release controlled Engineering documents."],
    capabilityNotes: ["Every seeded permission is scoped to the assignment division.", "This role has no seeded combined-lens or Asset Management permission."],
    implementationBoundary: "Division-scoped permissions exist. The full Engineering work-order lifecycle is still partial.",
    assignmentContext: "Engineering assignment only; division scope does not grant access to the other division.",
    documents: [document("design review report", "Engineering report", "in_review", "Engineering document review; release remains an eligible separate decision."), document("site progress brief", "Field report summary", "draft", "Engineering field evidence within the assigned division.")],
  }),
  role({
    code: "staff", name: "Staff", principal: "staff", divisions: ["ENG", "AMG", "COR"],
    purpose: "Carry out assigned work and maintain personal requests and records.",
    responsibilities: ["Track own leave, HR records and assigned checklists.", "Prepare own document drafts in an assigned division.", "Contribute to explicitly assigned projects and field reports."],
    capabilityNotes: ["The four seeded permissions all use own scope.", "Project membership and staff-principal checks provide some capabilities separately from role permissions."],
    implementationBoundary: "No division-wide project, people, finance or approval entitlement follows from the Staff role alone.",
    assignmentContext: "One sample Engineering assignment is shown. Asset Management and Corporate staff use the same bundle in their own assignment division.",
    documents: [document("work note", "Work note", "draft", "Own draft within an assigned division."), document("onboarding checklist", "Checklist", "draft", "Own assigned checklist; no other employee records.")],
  }),
  role({
    code: "finance_manager", name: "Finance Manager", principal: "staff", divisions: ["COR"],
    purpose: "Prepare financial records, payroll and journal posting with approval evidence.",
    responsibilities: ["Prepare payroll and review verified input records.", "Review supplier records and eligible finance approval steps.", "Post balanced journals through the controlled workflow."],
    capabilityNotes: ["The seeded bundle uses all scope for its listed finance capabilities.", "Payroll preparation does not grant HR or department approval permissions."],
    implementationBoundary: "Finance workflows exist locally; statutory settings, payment confirmation and hosted owner acceptance are not supplied by this reference.",
    assignmentContext: "Corporate finance assignment; all scope applies only to the listed permissions, not every module.",
    documents: [document("payroll preparation checklist", "Payroll checklist", "draft", "Synthetic checklist with no salaries, rates or real employee data."), document("journal review note", "Finance record", "in_review", "Synthetic record outline; posting and approvals are not performed.")],
  }),
  role({
    code: "finance_officer", name: "Finance Officer", principal: "staff", divisions: ["COR"],
    purpose: "Review expense evidence and maintain financial workflow records.",
    responsibilities: ["Review assigned expense steps.", "Maintain permitted finance records.", "Flag missing supporting evidence for review."],
    capabilityNotes: ["The seeded permissions are expense.review, finance.read and finance.manage, all at all scope.", "No payroll, salary-reading or journal-posting permission is included."],
    implementationBoundary: "Finance management permission is a defined bundle, not a substitute for transaction-specific approvals or payment acceptance.",
    assignmentContext: "Corporate finance review assignment without Finance Manager authority.",
    documents: [document("expense review checklist", "Expense evidence", "in_review", "Illustrative supporting evidence for a finance review step."), document("requisition note", "Requisition", "draft", "A sample outline with no live financial transaction.")],
  }),
  role({
    code: "hr_lead", name: "HR Lead", principal: "staff", divisions: ["COR"],
    purpose: "Maintain people records and guide HR and checklist workflows.",
    responsibilities: ["Maintain permitted people and HR records.", "Review leave and HR payroll approval steps.", "Coordinate onboarding and offboarding checklists."],
    capabilityNotes: ["People, HR, leave approval and checklist management use all scope.", "The HR payroll step is distinct from preparation and department approval."],
    implementationBoundary: "The HR Lead bundle exists. Complete HR acceptance and real employee provisioning remain outside sample content.",
    assignmentContext: "Corporate HR assignment with the exact seeded HR bundle; no real personnel records are present.",
    documents: [document("onboarding review", "Checklist", "in_review", "Synthetic HR process outline without personal details."), document("contract register note", "HR register", "draft", "Illustrative register entry without terms, pay or identities.")],
  }),
  role({
    code: "it_admin", name: "IT Administrator", principal: "it_admin", divisions: ["COR"],
    purpose: "Support technical operations and consent-bound access administration.",
    responsibilities: ["Review operational health and helpdesk work.", "Handle permission grants through the consent workflow.", "Use the permitted attendance export workflow."],
    capabilityNotes: ["The bundle contains rbac.grant, attendance.export, ops.read and helpdesk.manage.", "It does not include salary, payroll, finance, people-reading or HR-reading permissions."],
    implementationBoundary: "The application role is separate from infrastructure credentials. Backup, alert delivery and hosted operations acceptance remain gated.",
    assignmentContext: "Technical administration principal in Corporate. A title alone cannot bypass approved consent or database policy.",
    documents: [document("operations checklist", "Operations checklist", "draft", "Reference procedure only; no live host or backup readings."), document("access request checklist", "Access consent", "in_review", "Illustrates required consent without granting access.")],
  }),
  role({
    code: "platform_support", name: "Platform Support", principal: "it_admin", divisions: ["COR"],
    purpose: "Explain the separately gated, audited read-only View as support capability.",
    responsibilities: ["Inspect permitted support scenarios when explicitly enabled.", "Record a bounded inspection reason and end the session.", "Respect sensitive-role exclusions and session expiry."],
    capabilityNotes: ["Only impersonation.start, impersonation.end and impersonation.status are seeded.", "The feature switch defaults off. Membership is restricted to the database operator; sessions require native claims, exclude sensitive targets, and block writes."],
    implementationBoundary: "The seeded role and guards exist; this sample never starts a session, selects a real person or enables the feature. The example IT principal is not a schema requirement of the role.",
    assignmentContext: "Illustrative operator-managed support assignment only. It is not a selectable account or an impersonation grant.",
    documents: [document("support inspection checklist", "Support checklist", "draft", "Read-only reference with no target identity or session."), document("support closure note", "Support record", "draft", "Synthetic record outline; no audit event is written.")],
  }),
  role({
    code: "client", name: "Client", principal: "client", divisions: ["ENG", "AMG"],
    purpose: "Review permitted project information and released client material.",
    responsibilities: ["Follow explicitly assigned projects.", "Read released documents allowed by project and publication rules.", "Use the permitted project conversation."],
    capabilityNotes: ["The Client role has no seeded role-permission entries.", "Access instead depends on an active client principal, project membership and resource policies; client project visibility requires publication and recorded payment."],
    implementationBoundary: "Client project checks exist. No sample entry proves publication, payment, invitation or hosted external-user acceptance.",
    assignmentContext: "Sample Engineering project membership illustrates limited external access; a division label alone grants none.",
    documents: [document("released project report", "Client report", "released", "Illustrates a released document for an eligible assigned project; no release or payment is asserted."), document("project correspondence", "Project thread", "draft", "Only the assigned project's permitted conversation.")],
  }),
  role({
    code: "contractor", name: "Contractor", principal: "contractor", divisions: ["ENG", "AMG"],
    purpose: "Contribute field evidence and updates to assigned engagements.",
    responsibilities: ["Review permitted engagement material.", "Capture field reports and photos for assigned projects.", "Keep engagement updates within the project conversation."],
    capabilityNotes: ["The Contractor role has no seeded role-permission entries.", "Active contractor principal and explicit project membership gate field submission and project access."],
    implementationBoundary: "Field and project policies exist. Device, private-file delivery and hosted contractor acceptance remain separate verification work.",
    assignmentContext: "Sample Engineering engagement membership; no internal staff, finance or division-wide entitlement is implied.",
    documents: [document("site observation", "Field report", "draft", "Evidence outline for an explicitly assigned engagement."), document("released work brief", "Engagement brief", "released", "Illustrative released project material; no object key or file URL.")],
  }),
  role({
    code: "auditor", name: "Auditor", principal: "auditor", divisions: ["COR", "ENG", "AMG"],
    purpose: "Review assigned audit evidence and submit findings for approval.",
    responsibilities: ["Inspect permitted project evidence during the active seat period.", "Prepare findings for the controlled approval workflow.", "Respect project membership and seat expiry."],
    capabilityNotes: ["The Auditor role has no seeded role-permission entries and does not grant audit.read.", "An active auditor principal and assigned project gate findings; approving findings requires a separately eligible approver."],
    implementationBoundary: "The findings workflow exists. A reference seat is not an issued login, approved audit scope or accepted external audit.",
    assignmentContext: "Sample project-specific auditor seat with required expiry and approval described, but no actual seat is provisioned.",
    documents: [document("audit finding", "Audit finding", "draft", "Synthetic project finding awaiting an eligible approver."), document("evidence checklist", "Audit checklist", "draft", "Reference evidence list without real records or unrestricted audit-log access.")],
  }),
];

type PersonaInput = Omit<RolePersona, "permissions" | "sampleWorkspace"> & {
  readonly assignmentContext: string;
  readonly documents: readonly SampleDocument[];
};

function persona(input: PersonaInput): RolePersona {
  const { assignmentContext, documents: examples, ...details } = input;
  const entries = input.roleCodes.flatMap((code) => permissionBundles[code]);
  return {
    ...details,
    permissions: entries.filter((entry, index) => entries.findIndex((other) => other.code === entry.code && other.scope === entry.scope) === index),
    sampleWorkspace: sampleWorkspace(input.name, input.divisions[0], input.roleCodes, assignmentContext, examples),
  };
}

export const rolePersonas: readonly RolePersona[] = [
  persona({
    code: "engineering_engineer", name: "Engineer", kind: "composed", principal: "staff", divisions: ["ENG"], roleCodes: ["staff"],
    purpose: "Prepare Engineering work and field evidence for assigned projects.",
    responsibilities: ["Prepare own technical drafts.", "Capture site observations for assigned projects.", "Track personal requests and checklists."],
    capabilityNotes: ["Uses the existing Staff role in Engineering, with project membership recorded separately.", "Engineer is a job persona, not a seeded role or approval permission."],
    implementationBoundary: "The Staff bundle and field capture exist; dedicated work-order delivery remains planned.",
    assignmentContext: "Sample Engineering staff assignment plus an illustrative project membership; no new role code is created.",
    documents: [document("engineering field note", "Field report", "draft", "Own evidence for a member project."), document("technical review draft", "Engineering report", "draft", "Own draft; release requires an eligible document approver.")],
  }),
  persona({
    code: "engineering_pro_consultant", name: "Engineering Pro-Consultant", kind: "composed", principal: "staff", divisions: ["ENG"], roleCodes: ["staff"],
    purpose: "Provide senior technical advice and Engineering review for assigned projects.",
    responsibilities: ["Prepare technical advice for assigned projects.", "Review survey evidence and drawing revisions.", "Refer delivery and approval decisions to the eligible Engineering lead."],
    capabilityNotes: ["The baseline is the Staff bundle; the job title grants no director rights, line management or delegated approval authority.", "The blueprint's cover uses a separately approved delegation capped at five days, limited to permissions held by the covered person, with current eligibility and separation-of-duties checks."],
    implementationBoundary: "Delegation checks exist in SQL. No active delegation, Engineering Director assignment or extra permission is fabricated here.",
    assignmentContext: "Sample Engineering staff assignment; a hypothetical cover arrangement would require separately approved, time-bounded delegation.",
    documents: [document("technical advice note", "Engineering report", "draft", "Own advice draft for an assigned project."), document("cover review checklist", "Delegation checklist", "planned", "Illustrates checks before cover; it does not establish delegated authority.")],
  }),
  persona({
    code: "engineering_team_lead", name: "Engineering Team Lead", kind: "composed", principal: "staff", divisions: ["ENG"], roleCodes: ["staff"],
    purpose: "Coordinate a project team and handle only explicitly assigned manager steps.",
    responsibilities: ["Coordinate assigned project work and evidence.", "Review direct-report requests only when current manager routing permits it.", "Escalate department decisions to the appropriate role."],
    capabilityNotes: ["Uses Staff; Team Lead is not a seeded RBAC role.", "Manager-step eligibility comes from the requester's manager relationship and request state, not this title. It does not confer department-head authority."],
    implementationBoundary: "Manager-step routing exists. This sample creates no management relationship, approval decision or director permission.",
    assignmentContext: "Sample Engineering staff assignment and project coordination. A real manager relationship must be recorded separately.",
    documents: [document("team coordination note", "Project brief", "draft", "Illustrative project coordination without division-wide access."), document("manager review checklist", "Approval checklist", "planned", "Only a current eligible manager could act on a real pending step.")],
  }),
  persona({
    code: "asset_manager", name: "Asset Manager", kind: "composed", principal: "staff", divisions: ["AMG"], roleCodes: ["staff"],
    purpose: "Coordinate Asset Management work and prepare portfolio observations.",
    responsibilities: ["Coordinate assigned asset assessment work.", "Prepare condition summaries and escalation notes.", "Track own requests, drafts and checklists."],
    capabilityNotes: ["Uses Staff in Asset Management. The title does not grant registers.manage, finance access, the combined lens or approval authority.", "The blueprint places wider Asset Management oversight in the Central Director profile; additional authority would require an explicit assignment or approved grant."],
    implementationBoundary: "Asset registers and condition records are partial. Complete maintenance, property and portfolio management remain outside this persona's authority.",
    assignmentContext: "Sample Asset Management staff assignment with a project membership described separately; no manager-specific RBAC bundle exists.",
    documents: [document("portfolio observation note", "Asset assessment", "draft", "Own sample draft; no unrestricted portfolio or register access."), document("condition follow-up brief", "Condition report", "draft", "Illustrative findings for an assigned assessment.")],
  }),
  persona({
    code: "asset_analyst", name: "Asset Management Analyst", kind: "composed", principal: "staff", divisions: ["AMG"], roleCodes: ["staff"],
    purpose: "Prepare asset analysis from evidence available to an assigned project.",
    responsibilities: ["Organize assigned assessment evidence.", "Prepare own analysis drafts.", "Flag missing inputs without inventing values."],
    capabilityNotes: ["Uses the Staff bundle with own-scoped records in Asset Management.", "Analyst is not a finance permission, valuation authority or division-wide reporting role."],
    implementationBoundary: "Own drafts and assigned work are available; advanced analytics and complete portfolio acceptance are not certified.",
    assignmentContext: "Sample Asset Management staff assignment; project membership is a separate prerequisite to project evidence.",
    documents: [document("asset analysis note", "Asset assessment", "draft", "Illustrative analysis without prices, tax assumptions or real assets."), document("evidence gap checklist", "Checklist", "draft", "Own assigned checklist for missing assessment inputs.")],
  }),
  persona({
    code: "asset_surveyor", name: "Asset Surveyor", kind: "composed", principal: "staff", divisions: ["AMG"], roleCodes: ["staff"],
    purpose: "Capture condition and survey evidence for assigned Asset Management projects.",
    responsibilities: ["Capture field observations and retain conflict information.", "Prepare own condition reports.", "Submit evidence only to assigned projects."],
    capabilityNotes: ["Uses Staff in Asset Management; project membership gates field submission.", "Surveyor is not a seeded role and does not grant register management or document release."],
    implementationBoundary: "Profile-scoped field capture exists. Physical-device and complete asset survey workflow acceptance remain outstanding.",
    assignmentContext: "Sample Asset Management staff assignment plus an illustrative survey project membership.",
    documents: [document("condition survey", "Condition report", "draft", "Own assigned-project observation, with no live site or attachment."), document("survey field note", "Field report", "draft", "Sample capture outline; no offline queue or upload is created.")],
  }),
  persona({
    code: "legal_consultant", name: "Legal Consultant", kind: "planned", principal: "unassigned", divisions: ["COR"], roleCodes: [],
    purpose: "Describe the planned legal review contribution without inventing access authority.",
    responsibilities: ["Review proposed privacy and retention decisions.", "Identify questions requiring approved legal review.", "Define a future access scope before any provisioning."],
    capabilityNotes: ["There is no legal_consultant role or legal principal in the current database seed.", "No Staff role, permission, grant or identity is assigned by this reference."],
    implementationBoundary: "Planned persona only. The blueprint requests legal consultation but does not implement a legal access bundle or provide legal conclusions.",
    assignmentContext: "Planning placeholder with no assigned role. A future principal and access scope require explicit design and authorization.",
    documents: [document("privacy review questions", "Legal review outline", "planned", "Unfilled review questions; no legal advice or confidential case data."), document("retention review checklist", "Legal review outline", "planned", "Planning material only; no statutory assumptions or access entitlement.")],
  }),
];

export const referenceProfiles: readonly ReferenceProfile[] = [
  ...roleDefinitions,
  ...rolePersonas,
];
