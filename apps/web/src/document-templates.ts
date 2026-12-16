import { DIVISION_DOCUMENT_TEMPLATES, POLICY_DOCUMENT_TEMPLATES } from './reference/documents';
import { completionSections } from './template-completeness';
import { validateDocumentContent } from './document-content';
export const TEMPLATE_CATEGORIES = ['Engineering', 'Asset Management', 'Corporate & director', 'Finance', 'HR', 'External collaboration', 'Policy drafts'] as const;
export type TemplateCategory = typeof TEMPLATE_CATEGORIES[number];
export type TemplateDocumentType = 'RPT' | 'DWG' | 'LTR' | 'CTR' | 'VAR' | 'QTN' | 'PO' | 'INV' | 'MIN' | 'POL' | 'FRM' | 'CRT' | 'OTH';
export interface DocumentTemplate {
  id: string;
  title: string;
  category: TemplateCategory;
  type: TemplateDocumentType;
  description: string;
  sections: readonly (readonly [heading: string, prompts: string])[];
}

// Blank drafting resources only. No sample identities, commercial terms or approval decisions.
export const DOCUMENT_TEMPLATES: readonly DocumentTemplate[] = [
  { id: 'site-inspection', title: 'Site inspection report', category: 'Engineering', type: 'RPT', description: 'Record site observations, evidence, defects and follow-up responsibilities.', sections: [
    ["Inspection scope", "Site and exact area: [Complete]\nInspection date and inspector: [Complete]\nWork package and drawing revision: [Complete]\nAcceptance criteria and source: [Complete]"],
    ["Observations and evidence", "| Item / location | Observed condition / measurement | Criterion / evidence reference | Result / restriction |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nCoverage and inaccessible areas: [Record limitations; distinguish observations from reported information.]"],
    ["Corrections and verification", "| Finding reference | Required action | Owner / due date | Reinspection evidence / outcome |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nOverall recommendation: [State what the inspection supports and what remains unresolved.]"],
  ] },
  { id: 'engineering-progress', title: 'Engineering progress report', category: 'Engineering', type: 'RPT', description: 'Summarise delivery, milestones, constraints and decisions for a reporting period.', sections: [
    ["Reporting basis", "Reporting period and cut-off: [Complete]\nProject and work packages: [Complete]\nApproved programme revision: [Complete]\nMeasurement method and units: [Complete]"],
    ["Progress against plan", "| Milestone / work package | Planned / actual and unit | Variance / explanation | Evidence reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nCompleted work: [Summarise verified achievements; keep estimates and forecasts distinct.]"],
    ["Constraints and next period", "| Constraint / decision needed | Delivery impact / proposed response | Owner / decision due | Next activity / target date |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
  ] },
  { id: 'technical-query', title: 'Technical query / RFI', category: 'Engineering', type: 'FRM', description: 'Request a traceable clarification against a drawing, specification or site condition.', sections: [
    ["Query and reference", "RFI reference and date: [Complete]\nSender and respondent: [Complete]\nLocation and work package: [Complete]\nDrawing / spec revision: [Complete]\n\nQuestion: [Question and missing or conflicting information]\nEvidence: [Drawing markup, photo or calculation references.]"],
    ["Impact and proposed resolution", "Response required by and reason: [Complete]\nWork affected / interim restriction: [Complete]\nProgramme and cost impact basis: [Complete]\n\nProposed options: [Set out alternatives for review; do not assume approval.]"],
    ["Authorised response and implementation", "Response / evidence reference: [Complete]\nResponder / date / authority: [Complete]\nDocuments to revise: [Complete]\nImplementation owner / due: [Complete]\nClosure evidence: [Complete]"],
  ] },
  { id: 'variation-assessment', title: 'Variation assessment', category: 'Engineering', type: 'VAR', description: 'Compare a proposed scope change with the approved baseline before a decision.', sections: [
    ["Baseline and proposed change", "Change reference and request date: [Complete]\nOriginator and authority: [Complete]\nContract / baseline scope and revision: [Complete]\n\nProposed change: [Describe the addition, omission or substitution and its reason.]"],
    ["Options and impact assessment", "| Option / affected scope | Technical / safety implications | Time impact / basis | Cost / currency / source |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nAssumptions and exclusions: [State unverified inputs and dependencies.]"],
    ["Recommendation and decision", "Recommended option and rationale: [Complete]\nDecision required by: [Complete]\nDecision authority: [Complete]\nRecorded decision / conditions / reference: [Complete]\nImplementation owner and revised baseline: [Complete]"],
  ] },
  { id: 'engineering-handover', title: 'Engineering handover checklist', category: 'Engineering', type: 'FRM', description: 'Track as-built records, tests, outstanding work and handover evidence.', sections: [
    ["Handover scope", "Project / work package: [Complete]\nTransferring and receiving teams: [Complete]\nHandover date: [Complete]\nCompletion criteria / authority: [Complete]"],
    ["Handover evidence register", "| Required deliverable | Document / revision | Check / received status | Owner / outstanding action |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nInclude as-built drawings, tests, commissioning records, operating manuals, training and asset schedules relevant to the scope."],
    ["Outstanding work and acceptance", "| Exception / use restriction | Owner / due date | Closure evidence required | Receiving decision / reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nAcceptance remains pending until the authorised recipient records the scope and conditions accepted."],
  ] },
  { id: 'asset-condition', title: 'Asset condition survey', category: 'Asset Management', type: 'RPT', description: 'Capture asset condition, evidence, service impact and recommended work.', sections: [
    ["Survey details", "Asset ID and location: [Complete]\nSurvey date and surveyor: [Complete]\nMethod and rating definitions: [Complete]\nAccess and inspection limitations: [Complete]"],
    ["Component condition record", "| Component / location | Condition / measurement and unit | Rating / rationale | Photo / reading reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Recommended work", "| Intervention / priority reason | Service / safety impact | Owner / target date | Estimate source / next inspection |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nImmediate restrictions: [Record confirmed controls and the responsible authority.]"],
  ] },
  { id: 'maintenance-work-order', title: 'Maintenance work order', category: 'Asset Management', type: 'FRM', description: 'Plan work, record checks and capture completion evidence for an asset.', sections: [
    ["Work request and authorisation", "Work order / asset / location: [Complete]\nFault and service impact: [Complete]\nRequired work and target date: [Complete]\nAssigned team / approval reference: [Complete]"],
    ["Preparation and execution", "| Task / sequence | Resources / parts | Permit / isolation / control | Completion / test criterion |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nAccess and work window: [Record agreed arrangements and missing prerequisites.]"],
    ["Completion and return to service", "Actual work and start / finish: [Complete]\nParts used and cost evidence: [Complete]\nTest results / evidence: [Complete]\nOutstanding defects or restrictions: [Complete]\nVerifier and return-to-service decision reference: [Complete]"],
  ] },
  { id: 'asset-custody', title: 'Asset custody handover', category: 'Asset Management', type: 'FRM', description: 'Document custody, condition, accessories and return arrangements.', sections: [
    ["Custody transfer", "Transfer reference / date / location: [Complete]\nAsset ID and description: [Complete]\nCurrent and receiving custodian: [Complete]\nPermitted use / authority: [Complete]\nReturn date or trigger: [Complete]"],
    ["Condition and contents", "| Asset / accessory | Quantity / serial reference | Condition at transfer | Evidence / exception |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Acknowledgement and return", "Receiving acknowledgement / date: [Complete]\nResponsibility and operating instructions: [Complete]\nReturn condition / evidence: [Complete]\nReturn date and receiving record: [Complete]\nUnresolved loss / damage / follow-up: [Complete]"],
  ] },
  { id: 'asset-disposal', title: 'Asset disposal recommendation', category: 'Asset Management', type: 'RPT', description: 'Compare retention, repair, transfer and disposal before authorisation.', sections: [
    ["Asset and reason for review", "Asset ID and custodian: [Complete]\nCondition / service history: [Complete]\nReason for proposed disposal: [Complete]\nValuation date / currency / source: [Complete]"],
    ["Options appraisal", "| Retain / repair / transfer / dispose | Cost / recovery and source | Service / risk consequence | Constraints / rationale |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nData removal and environmental requirements: [Applicable reviewed requirements and evidence needed.]"],
    ["Recommendation and disposal record", "Preferred option and basis: [Complete]\nDecision authority / reference: [Complete]\nMethod / recipient / date if authorised: [Complete]\nCustody and completion evidence: [Complete]\nRegister update / verifier: [Complete]"],
  ] },
  { id: 'director-decision', title: 'Director decision brief', category: 'Corporate & director', type: 'RPT', description: 'Present a decision, options, evidence and accountable follow-up.', sections: [
    ["Decision requested", "Decision and deadline: [Complete]\nSponsor and accountable owner: [Complete]\nAuthority / mandate reference: [Complete]\n\nExecutive recommendation: [State the proposed decision and the principal reason.]\nBackground: [Summarise the need and source evidence.]"],
    ["Options and trade-offs", "| Option | Benefit / evidence | Cost / delivery / people impact | Risk / dependency |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nDeclared interests and independent review: [Record actual declarations and review references.]"],
    ["Decision and implementation", "Recorded decision / date / authority: [Complete]\nConditions or dissent: [Complete]\nAction owner and due date: [Complete]\nSuccess measure and review date: [Complete]"],
  ] },
  { id: 'management-minutes', title: 'Management meeting minutes', category: 'Corporate & director', type: 'MIN', description: 'Record agenda items, decisions, action owners and review of earlier actions.', sections: [
    ["Meeting details", "Meeting reference / date / time zone: [Complete]\nLocation / chair / minute-taker: [Complete]\nParticipants and apologies: [Complete]\nAuthority / quorum where required: [Complete]\nPrevious minutes and action record: [Complete]"],
    ["Discussion and decisions", "| Agenda item / source | Discussion / differing views | Decision / authority | Declared interest / condition |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Action register and next meeting", "| Action / previous action reference | Owner | Due date | Status / completion evidence |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nNext meeting: [Date, purpose and proposed agenda.]\nCorrections to minutes: [Item reference and agreed correction.]"],
  ] },
  { id: 'policy-draft', title: 'Company policy draft', category: 'Corporate & director', type: 'POL', description: 'Structure a proposed policy with ownership, review and controlled release details.', sections: [
    ["Purpose, scope and ownership", "Policy objective: [Complete]\nActivities / people / jurisdictions covered: [Complete]\nExclusions: [Complete]\nPolicy owner: [Complete]\nDefinitions and supporting references: [Complete]"],
    ["Requirements and responsibilities", "| Requirement | Responsible role | Procedure / control | Evidence retained |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nProposed policy wording: [Set out clear requirements with specialist-reviewed sources where needed.]"],
    ["Exceptions, implementation and review", "Exception request / decision authority: [Complete]\nEscalation / complaint route: [Complete]\nTraining and communication: [Complete]\nEffectiveness measure / review trigger: [Complete]\nSpecialist review / approval / effective date: [Pending authorised review]"],
  ] },
  { id: 'risk-register-review', title: 'Risk register review', category: 'Corporate & director', type: 'RPT', description: 'Review risks, controls, evidence and decisions using the organisation’s agreed method.', sections: [
    ["Review scope and criteria", "Business area / period: [Complete]\nRisk owner and participants: [Complete]\nAssessment method / scale definitions: [Complete]\nPrevious review reference: [Complete]"],
    ["Risk and control register", "| Risk ID / cause / consequence | Current control / evidence | Inherent / residual rating and basis | Treatment / owner / due |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Decisions and monitoring", "| Risk reference | Decision / acceptance authority | Indicator / review trigger | Action evidence / next review |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nKeep planned controls separate from controls verified in operation."],
  ] },
  { id: 'supplier-quotation', title: 'Supplier quotation comparison', category: 'Finance', type: 'QTN', description: 'Compare supplier scope, price sources, exclusions and delivery terms.', sections: [
    ["Requirement and comparison basis", "Requisition / specification revision: [Complete]\nRequired scope and evaluation criteria: [Complete]\nComparison date / currency: [Complete]\nCurrency conversion source and date if needed: [Complete]"],
    ["Supplier comparison", "| Supplier / quote / validity | Comparable scope / exclusions | Amount / currency / tax basis | Delivery / payment / warranty terms |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nAdjustments to make offers comparable: [Document quantities, omitted scope and evidenced charges; do not assume rates.]"],
    ["Evaluation and recommendation", "| Criterion / evidence | Supplier assessment | Clarification / owner / due | Recommendation / rationale |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nConflicts declared: [Record.]\nSelected supplier / approval reference: [Pending authorised decision.]"],
  ] },
  { id: 'purchase-order', title: 'Purchase order draft', category: 'Finance', type: 'PO', description: 'Prepare order details from an authorised requisition and reviewed supplier quote.', sections: [
    ["Order and delivery details", "Requisition / approval reference: [Complete]\nSupplier / quotation / order currency: [Complete]\nDelivery address / contact / required date: [Complete]"],
    ["Order lines", "| Item / specification / unit | Quantity | Unit rate | Line amount |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nSubtotal: [Amount]\nDiscount / charges / tax: [Verified basis and amounts]\nOrder total: [Amount and currency]\nPayment terms: [Approved terms / source]"],
    ["Acceptance and issue controls", "Delivery milestones / receipt evidence: [Complete]\nInspection and acceptance criteria: [Complete]\nReferenced terms / revision: [Complete]\n\n- [ ] Scope, quantities and totals checked\n- [ ] Budget, supplier and approval verified\n- [ ] Delivery and terms agreed"],
  ] },
  { id: 'invoice-check', title: 'Invoice review checklist', category: 'Finance', type: 'FRM', description: 'Match an invoice to approved orders and receipt evidence before a payment decision.', sections: [
    ["Invoice and matching records", "Invoice / supplier / date: [Complete]\nOrder or contract reference: [Complete]\nReceipt or completion evidence: [Complete]\nCurrency / amount / due date: [Complete]\nDuplicate check sources / result: [Complete]"],
    ["Verification schedule", "| Invoice item / check | Invoiced value | Expected value / evidence | Difference / outcome |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nCheck quantities, prices, totals, supplier verification, receipt and applicable tax treatment against approved sources."],
    ["Exceptions and payment recommendation", "| Discrepancy / affected amount | Recommended action | Owner / due date | Disposition / evidence |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nReconciled payable amount: [Verified amount and basis]\nApproval / payment evidence: [Record separately; checking does not confirm payment.]"],
  ] },
  { id: 'expense-evidence', title: 'Expense evidence cover sheet', category: 'Finance', type: 'FRM', description: 'Organise receipts, business purpose and coding for an expense request.', sections: [
    ["Claim and business purpose", "Claimant / period / authorisation reference: [Complete]\nProject / approved account allocation: [Complete]\nBusiness purpose: [Complete]"],
    ["Expense and receipt schedule", "| Date / supplier / item | Business purpose / allocation | Amount / currency | Receipt reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nTotals by currency: [Keep currencies separate.]\nAdvance / previous reimbursement: [Amount and evidence]\nRequested balance: [Amount and calculation]\nConversion basis if needed: [Rate, source and date]"],
    ["Evidence checks and exceptions", "| Missing evidence / discrepancy | Resolution required | Owner / due | Outcome / reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\n- [ ] Receipts reconcile to lines\n- [ ] Duplicates and advances checked\n- [ ] Required authorisation linked"],
  ] },
  { id: 'onboarding-checklist', title: 'Employee onboarding checklist', category: 'HR', type: 'FRM', description: 'Coordinate onboarding responsibilities, access requests and completion evidence.', sections: [
    ["Role and readiness plan", "Employee reference / role / division: [Complete]\nStart date / manager: [Complete]\nCoordinator: [Complete]\nApproved engagement reference: [Complete]"],
    ["Onboarding tasks", "| Task / prerequisite | Owner / target date | Status / completed date | Evidence reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nInclude equipment, approved access and expiry, induction, policy acknowledgements, role training and initial objectives. Reference sensitive records without copying their contents."],
    ["Readiness gaps and check-in", "| Outstanding requirement / impact | Action / support needed | Owner / due | Decision / evidence |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nInitial manager check-in: [Date and objectives to review.]"],
  ] },
  { id: 'offboarding-checklist', title: 'Employee offboarding checklist', category: 'HR', type: 'FRM', description: 'Coordinate knowledge transfer, access closure and return of company property.', sections: [
    ["Plan and handover authority", "Employee / role reference: [Complete]\nEffective date / approved instruction: [Complete]\nCoordinator and manager: [Complete]\n\n| Open work / record | Receiving owner | Transfer due | Handover evidence |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Access, assets and records", "| Account / asset / action | Owner / scheduled date | Actual outcome / date | Verification reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nInclude sessions, delegated authority, keys/devices, shared records and applicable retention instructions. A requested revocation is not verified completion."],
    ["Exceptions and closure", "Unreturned assets / access gaps: [Complete]\nOutstanding obligations / authorised team: [Complete]\nFollow-up owner and due date: [Complete]\nClosure review reference: [Complete]"],
  ] },
  { id: 'performance-review', title: 'Performance review outline', category: 'HR', type: 'FRM', description: 'Record agreed objectives, evidence, feedback and a development plan.', sections: [
    ["Review basis", "Employee / reviewer reference: [Complete]\nReview period: [Complete]\nAgreed objectives reference: [Complete]\nAssessment method / defined scale: [Complete]"],
    ["Objectives and discussion", "| Objective / expected outcome | Observed result / evidence | Assessment / constraints | Employee response |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nStrengths and development needs: [Evidence-based observations; distinguish facts from interpretation.]"],
    ["Agreed development plan", "| Action / success measure | Support required | Owner / target date | Agreement / review date |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nComments or disagreement: [Record accurately.]\nAcknowledgement: [Reference and date; acknowledgement need not imply agreement.]"],
  ] },
  { id: 'leave-handover', title: 'Leave handover note', category: 'HR', type: 'FRM', description: 'Prepare coverage and open actions alongside the separate leave approval request.', sections: [
    ["Coverage and authority", "Leave request / approval reference: [Complete]\nCoverage dates / return date: [Complete]\nManager / agreed covering role: [Complete]\nDelegation scope and limits: [Complete]"],
    ["Open work and deadlines", "| Item / current status | Next action / deadline | Cover owner | Controlled record / evidence |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Escalation and return", "Urgent decision / escalation route: [Complete]\nAccess verified / outstanding request: [Complete]\nUncovered duty / resolution: [Complete]\nReturn handback date and actions: [Complete]\n\nUse controlled record references; never include passwords."],
  ] },
  { id: 'client-transmittal', title: 'Client document transmittal', category: 'External collaboration', type: 'LTR', description: 'List the exact released revisions shared with an authorised recipient.', sections: [
    ["Issue details", "Transmittal reference / date: [Complete]\nProject and authorised recipient: [Complete]\nIssue purpose / message: [Complete]\nResponse required by: [Complete]"],
    ["Document issue register", "| Document number / title | Revision / release reference | Purpose / authorised use | Filename / controlled reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nSuperseded issue references: [Record or confirm none.]\nRecipient access checked: [Role / date / evidence]"],
    ["Response and delivery record", "Requested response / responsible role: [Complete]\nSent date / authorised channel: [Complete]\nReceipt acknowledgement reference: [Complete]\nResponse / decision / follow-up: [Complete]\n\nUse the authorised document channel; exclude private storage URLs. Acknowledgement does not establish acceptance."],
  ] },
  { id: 'contractor-method', title: 'Contractor method statement outline', category: 'External collaboration', type: 'RPT', description: 'Request a contractor’s work sequence, controls, responsibilities and review evidence.', sections: [
    ["Scope and prerequisites", "Contractor / project / work package: [Complete]\nWork area / interfaces / work window: [Complete]\nDrawings and specifications: [Complete]\nResources / competence / permits: [Complete]"],
    ["Method sequence and controls", "| Step / activity | Method / resources | Hazard / interface / control | Responsible role |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Inspection, contingency and authorisation", "| Stage / hold point | Acceptance criterion / source | Check owner / timing | Required evidence |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nEmergency and stop-work arrangements: [Controlled plan / triggers]\nReinstatement / waste controls: [Requirements]\nAuthorisation to proceed / briefing record: [Pending]\nMethod changes: [Record revised scope, review and approval.]"],
  ] },
  { id: 'external-audit-finding', title: 'External audit finding', category: 'External collaboration', type: 'RPT', description: 'Record objective evidence, the applicable criterion and a requested management response.', sections: [
    ["Scope and applicable criterion", "Engagement / finding reference: [Complete]\nActivity / location / period: [Complete]\nFinding author / date: [Complete]\nExact criterion / source revision: [Complete]\nClassification method: [Complete]"],
    ["Evidence and observed gap", "| Observed condition | Evidence / date | Sample / scope limitation | Gap against criterion |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nConfirmed effect: [Evidence-supported consequence]\nPotential risk: [Assessment and basis; distinguish from events]"],
    ["Response, correction and closure", "| Management response / cause | Containment / corrective action | Owner / due | Effectiveness / closure evidence |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nClosure criteria and authority: [Required evidence and authorised decision; reported completion alone is insufficient.]"],
  ] },
  { id: 'client-meeting', title: 'Client coordination minutes', category: 'External collaboration', type: 'MIN', description: 'Capture shared delivery issues, decisions and actions within the authorised project scope.', sections: [
    ["Meeting and agenda", "Project / meeting reference: [Complete]\nDate / time zone / location: [Complete]\nChair / participants / apologies: [Complete]\nAgenda / shared source revisions: [Complete]\nPrevious action record: [Complete]"],
    ["Discussion and decisions", "| Agenda item | Facts / differing positions | Proposal / rationale | Decision / authority reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nScope, fee or programme changes: [Reference the separate change process; minutes alone do not approve a variation.]"],
    ["Actions and circulation", "| Action / agenda reference | Owner | Due date | Status / evidence |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nAuthorised recipients: [Verified scope]\nNext meeting / corrections: [Date, purpose and item references]"],
  ] },
  ...DIVISION_DOCUMENT_TEMPLATES,
  ...POLICY_DOCUMENT_TEMPLATES,
];

export const DOCUMENT_EXCERPT_BYTES = 4096;

export function templateOutline(template: DocumentTemplate): string {
  return `# ${template.title}\n\nStatus: Draft for review\nDocument number: [assigned when the document draft is created] DRN-[division]-[project]-[type]-[sequence]-R[revision]\nProject / division: [Select authorised scope]\nRevision / date / change: [Revision / date / reason]\n\n${completionSections(template).map(([heading, prompts]) => `## ${heading}\n\n${prompts}`).join('\n\n')}\n`;
}

export function filterDocumentTemplates(query: string, category: string = 'all'): readonly DocumentTemplate[] {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return DOCUMENT_TEMPLATES.filter(template => (category === 'all' || category === template.category) && terms.every(term =>
    `${template.title} ${template.category} ${template.type} ${template.description} ${template.sections.flat().join(' ')}`.toLocaleLowerCase().includes(term)));
}

export function documentExcerptBytes(excerpt: string): number {
  return new TextEncoder().encode(excerpt).length;
}

export function validateDocumentExcerpt(excerpt: string): void {
  if (documentExcerptBytes(excerpt) > DOCUMENT_EXCERPT_BYTES) throw new Error('The document excerpt is limited to 4 KB. Shorten the excerpt and keep the full content in your document file.');
}

export function templateDraft(template: DocumentTemplate, outline: string = templateOutline(template)): { p_title: string; p_type: string; p_excerpt: string } {
  validateDocumentContent(outline);
  const excerpt = documentExcerptBytes(outline) <= DOCUMENT_EXCERPT_BYTES ? outline : `${template.title}\n\n${template.description}\n\nFull content is held in the editable DOCX working copy. Attach that file to this draft before review. This excerpt is a catalogue summary, not the complete document.`;
  return { p_title: template.title, p_type: template.type, p_excerpt: excerpt };
}

export function templateOutlineStorageKey(profileId: string, templateId: string): string {
  return `xelra-document-template:${profileId}:${templateId}`;
}
