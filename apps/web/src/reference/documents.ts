import type { DocumentTemplate } from '../document-templates';
import { POLICY_REFERENCES } from './policies';

type Sections = DocumentTemplate['sections'];
const document = (id: string, title: string, category: DocumentTemplate['category'], type: DocumentTemplate['type'], description: string, sections: Sections): DocumentTemplate => ({ id, title, category, type, description, sections });
export const DIVISION_DOCUMENT_TEMPLATES: readonly DocumentTemplate[] = [
  document('material-test-report', 'Material test report', 'Engineering', 'RPT', 'Trace sample custody, methods, calibrated equipment and technical disposition.', [
    ["Sample and custody", "Material / batch / source: [Complete]\nSampling location / collector / date: [Complete]\nReceipt / storage / custody reference: [Complete]\nSpecification / acceptance criteria: [Complete]"],
    ["Method and results", "Laboratory / method / revision / date: [Complete]\nInstrument / calibration record: [Complete]\nPreparation / conditions / deviations: [Complete]\n\n| Sample / measurement | Result / unit / uncertainty | Criterion / source | Assessment / raw record |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Interpretation and disposition", "Anomalies and limitations: [Complete]\nRetest / quarantine / corrective action: [Complete]\nAction owner / due date: [Complete]\nAuthorised release / reject / hold reference: [Complete]"],
  ]),
  document('site-diary', 'Site diary', 'Engineering', 'RPT', 'A factual daily record of work, measurements, instructions and constraints, ready for field capture.', [
    ["Daily context", "Project / date / shift: [Complete]\nWork areas / supervision: [Complete]\nWeather / access / effect on work: [Complete]"],
    ["Work, resources and events", "| Area / work completed | Measured quantity / unit | Labour / plant / hours | Photo / test / delivery reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nInstructions / visits / inspections: [Time, source and authority; identify pending written confirmation.]"],
    ["Interruptions and next shift", "| Delay / hazard / defect | Time / duration / effect | Control / next action | Owner / due |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nUnfinished work and evidence sync status: [Verified position at handover.]"],
  ]),
  document('site-instruction', 'Site instruction', 'Engineering', 'LTR', 'Issue a controlled instruction tied to contractual authority and current drawings.', [
    ["Instruction authority", "Project / location / recipient: [Complete]\nIssuer / verified mandate: [Complete]\nContract clause / originating query: [Complete]\nIssue date / required completion: [Complete]"],
    ["Required work and limits", "| Work item / location | Required action | Acceptance / hold point | Drawing / specification revision |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nExclusions and interfaces: [Define boundaries.]"],
    ["Acknowledgement and change control", "Recipient acknowledgement / date: [Complete]\nCost / programme / scope impact: [Complete]\nSeparate variation reference: [Complete]\nCompletion evidence / reviewer: [Complete]\n\nReceipt does not establish variation approval or agreement on entitlement."],
  ]),
  document('snag-list', 'Snag list', 'Engineering', 'FRM', 'Track location-specific outstanding work through reinspection and closure.', [
    ["Inspection basis", "Project / area / date: [Complete]\nInspectors / scope / inaccessible areas: [Complete]\nAcceptance criteria / drawing revision: [Complete]"],
    ["Outstanding items", "| ID / precise location | Defect / photo reference | Required correction / priority | Owner / due date |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nUse or handover restrictions: [Authorised controls and rationale.]"],
    ["Reinspection and closure", "| Item ID | Correction evidence | Verifier / reinspection date | Outcome / residual exception |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
  ]),
  document('completion-certificate', 'Completion certificate draft', 'Engineering', 'CRT', 'Prepare a completion recommendation for the authorised certifier; an outline is never a certificate.', [
    ["Proposed certificate scope", "Contract / works / completion definition: [Complete]\nProposed effective date: [Complete]\nCertifier / appointment authority: [Complete]\nInspection date / participants: [Complete]\n\nDraft for the authorised certifier; no certification has occurred."],
    ["Completion evidence", "| Requirement / scope | Test / as-built / manual reference | Verified status | Outstanding matter |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Exceptions and determination", "Incomplete work / defects / restrictions: [Complete]\nOwner / due date / closure evidence: [Complete]\nProposed determination and conditions: [Complete]\nDefects obligations / financial hand-off source: [Complete]\nIssued certificate reference if authorised: [Complete]"],
  ]),
  document('design-review-record', 'Design review record', 'Engineering', 'RPT', 'Capture independent technical checks, interfaces, departures and close-out.', [
    ["Design and review basis", "Design package / revision / purpose: [Complete]\nCriteria / assumptions / source: [Complete]\nReview scope / independent reviewer: [Complete]\nExcluded disciplines / dependencies: [Complete]"],
    ["Checks and findings", "| Finding ID / calculation / interface | Check / criterion / source | Finding / significance | Designer response / revision |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Verification and release", "| Finding ID | Resolution evidence | Checker / date | Open restriction / disposition |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nRelease authority and conditions: [Pending; review does not replace required statutory approvals.]"],
  ]),
  document('engineering-method-statement', 'Engineering method statement', 'Engineering', 'RPT', 'Define a practical work sequence with safety controls, quality hold points and evidence.', [
    ["Scope and prerequisites", "Work package / location / drawings: [Complete]\nCompetence / supervision / materials: [Complete]\nPlant / access / permits: [Complete]\nApplicable risk assessment: [Complete]"],
    ["Work sequence", "| Step / activity | Method / resources | Hazard / control / quality check | Hold point / responsible role |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Contingency and completion", "Stop-work triggers / emergency reference: [Complete]\nFailure response / restart authority: [Complete]\nInspection and test evidence: [Complete]\nReinstatement / environmental controls: [Complete]\nBriefing record / revision / approval: [Complete]"],
  ]),
  document('asset-register-extract', 'Asset register extract', 'Asset Management', 'RPT', 'Describe a controlled asset-data extract with scope, confidence and data provenance.', [
    ["Extract scope and provenance", "Portfolio / classes / locations / filters: [Complete]\nSource register / version / as-of date: [Complete]\nAuthorised audience / owner: [Complete]\nComplete extract or selected subset: [Complete]"],
    ["Asset records", "| Asset ID / hierarchy / class | Location / custodian | Condition / criticality / restrictions | Source / survey date / confidence |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Quality and reconciliation", "| Missing / conflicting value | Validation evidence / coverage | Proposed correction / owner | Applied change / next review |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nPreserve source identifiers; do not treat proposed corrections as applied changes."],
  ]),
  document('asset-condition-report', 'Asset condition assessment report', 'Asset Management', 'RPT', 'Turn field observations into supported condition ratings and intervention priorities.', [
    ["Inspection basis", "Asset hierarchy / scope / date: [Complete]\nMethod / competence / equipment: [Complete]\nRating definitions and approved source: [Complete]\nCoverage / inaccessible components: [Complete]"],
    ["Condition findings", "| Asset / component | Observation / unit / photo | Rating / confidence / basis | Service implication / restriction |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Intervention and assurance", "| Repair / monitor / investigate | Priority / uncertainty | Owner / due / estimate source | Acceptance / register update |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nSeparate observed defects from inferred causes and record further checks required."],
  ]),
  document('lifecycle-cost-summary', 'Lifecycle cost model summary', 'Asset Management', 'RPT', 'Make cost assumptions and option sensitivities transparent without presenting estimates as commitments.', [
    ["Model basis", "Asset / service level / horizon: [Complete]\nBaseline option / model reference: [Complete]\nCurrency / price date / real or nominal: [Complete]\nDiscount / escalation / residual assumptions and sources: [Complete]"],
    ["Cost inputs and comparison", "| Option / cost item | Amount / timing / unit | Source / calculation | Uncertainty / exclusion |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nInclude acquisition, operation, maintenance, renewal, disposal and residual value where relevant. Compare options on the same service and price basis."],
    ["Sensitivity and recommendation", "| Changed assumption / scenario | Calculated result / method | Effect on preferred option | Validation / decision needed |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nPreferred option and affordability: [Reasoned recommendation; estimates are not commitments.]"],
  ]),
  document('asset-business-case', 'Infrastructure business case outline', 'Asset Management', 'RPT', 'Connect service need, options, affordability, procurement and measurable benefits.', [
    ["Need and baseline", "Service problem / affected assets: [Complete]\nEvidence / stakeholders: [Complete]\nObjectives / baseline measures: [Complete]\nConstraints / decision deadline: [Complete]"],
    ["Options and affordability", "| Baseline / alternative | Benefit / measure / evidence | Lifecycle cost / currency / source | Risk / funding / constraint |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Delivery, benefits and decision", "| Benefit / delivery milestone | Baseline / target / method | Owner / review date | Dependency / decision gate |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nRecommended option: [Trade-offs and sensitivities]\nProcurement / independent review / approval: [Readiness and pending decisions]"],
  ]),
  document('asset-risk-assessment', 'Asset risk assessment', 'Asset Management', 'RPT', 'Record failure consequences, controls and justified residual-risk decisions.', [
    ["Asset and assessment context", "Assets / service / dependencies / redundancy: [Complete]\nAssessment date / horizon / participants: [Complete]\nLikelihood / consequence / acceptance criteria: [Complete]\nEvidence limitations: [Complete]"],
    ["Failure and control register", "| Risk ID / failure / cause | Consequence / existing control | Evidence / inherent rating | Residual rating / rationale |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Treatment and acceptance", "| Risk ID / treatment / interim control | Owner / due | Verification evidence | Acceptance authority / review trigger |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nPlanned controls do not reduce current risk until verified in operation."],
  ]),
  document('asset-procurement-cover', 'Asset procurement package cover', 'Asset Management', 'RPT', 'Index scope, performance requirements, evidence and approvals for procurement readiness.', [
    ["Package scope", "Business case / service outcome: [Complete]\nAssets / package boundaries: [Complete]\nProcurement stage / authority: [Complete]\nSubmission purpose / due date: [Complete]"],
    ["Controlled package index", "| Specification / drawing / document | Revision / date | Purpose / evaluation input | Readiness / owner |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Readiness and outstanding actions", "| Check / interface / missing item | Evidence / acceptance criterion | Owner / due | Issue decision / reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nConfirm quantities, performance, evaluation method, delivery constraints and data handover obligations against the indexed documents."],
  ]),
  document('assurance-cycle-report', 'Assurance cycle report', 'Asset Management', 'RPT', 'Show what was checked, what remains uncertain and who accepted corrective evidence.', [
    ["Assurance mandate and coverage", "Portfolio / period / mandate / criteria: [Complete]\nReviewer independence: [Complete]\nSampling / evidence sources: [Complete]\nCoverage / exclusions / limitations: [Complete]"],
    ["Findings and corrective actions", "| Finding ID / control / test | Evidence / consequence | Correction / owner / due | Prior-cycle action status |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |"],
    ["Verification and conclusion", "| Finding ID | Corrective evidence | Effectiveness check / verifier | Closure / escalation reference |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nConclusion and next cycle: [State only what the examined evidence supports, residual issues and next review.]"],
  ]),
  document('lease-summary', 'Lease summary', 'Asset Management', 'RPT', 'Index signed lease terms and exceptions without creating or interpreting legal rights.', [
    ["Signed sources and premises", "Property / unit / interest: [Complete]\nExecuted lease / parties / dates: [Complete]\nAmendments / missing documents: [Complete]\nPrepared by / legal reviewer: [Complete]\n\nWorking summary; it does not replace the signed documents."],
    ["Term and financial schedule", "| Term / obligation | Recorded provision / amount / unit | Exact clause / document | Verification / ambiguity |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nCover commencement, expiry, breaks, notice, rent, escalation, deposit, service charge, responsibilities and insurance where stated."],
    ["Dates and review actions", "| Notice / renewal / review event | Date / calculation source | Owner / action due | Legal question / resolution |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nDo not infer rights or create terms absent from the executed sources."],
  ]),
  document('valuation-note', 'Valuation note', 'Asset Management', 'RPT', 'Capture the purpose, basis, date and limitations of a valuation for qualified review.', [
    ["Instruction and basis", "Asset / interest / intended audience: [Complete]\nPurpose / confirmed instruction: [Complete]\nValuation and inspection dates: [Complete]\nBasis / competent valuer / appointment: [Complete]"],
    ["Evidence and method", "| Asset fact / comparable | Source / date | Value / unit / adjustment | Relevance / limitation |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nMethod and calculation reference: [Documented basis]\nCurrency / assumptions / sensitivity: [Verified inputs and unresolved checks]"],
    ["Provisional conclusion and restrictions", "Supported value or range / calculation: [Complete]\nUncertainty / limitations / conflicts: [Complete]\nIntended use / restrictions: [Complete]\nQualified valuer review and issue reference: [Complete]\n\nDraft working note; not an issued statutory valuation."],
  ]),
  document('portfolio-review-pack', 'Portfolio review pack', 'Asset Management', 'RPT', 'Bring service performance, risk, costs and investment choices into one accountable review.', [
    ["Portfolio and reporting basis", "Assets / regions / period / cut-off: [Complete]\nService objectives / data coverage: [Complete]\nSource records / currency / price basis: [Complete]\nDecisions required: [Complete]"],
    ["Performance and outlook", "| Asset group / measure | Actual / period / unit | Target / forecast / source | Variance / risk / explanation |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nCondition, backlog and investment outlook: [Distinguish committed interventions from proposals.]"],
    ["Priorities and decisions", "| Option / business case | Cost / benefit / risk / basis | Decision / accountable owner | Action / review date |\n| --- | --- | --- | --- |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n| [Enter] | [Enter] | [Enter] | [Enter] |\n\nEvidence gaps and next assurance cycle: [Coverage, dependencies and required checks.]"],
  ]),
];

export const POLICY_DOCUMENT_TEMPLATES: readonly DocumentTemplate[] = POLICY_REFERENCES.map(policy => ({
  id: policy.id, title: policy.title, category: 'Policy drafts', type: 'POL', description: `Draft · requires Dreniak legal review. ${policy.purpose}`,
  sections: [
    ['Purpose and scope', `${policy.purpose}\nScope: ${policy.scope}\nPolicy owner: [confirm ${policy.ownerRole}]`],
    ['Responsibilities', '| Responsibility | Accountable role | Evidence / escalation |\n| --- | --- | --- |\n' + policy.responsibilities.map(item => `| ${item} | [Confirm role] | [Record / route] |`).join('\n')],
    ['Proposed procedure', policy.procedure.map((item, index) => `${index + 1}. ${item}`).join('\n')],
    ...(policy.jurisdictionNotes || []).map(note => [note.split(' — ')[0], `${note}\nReviewed source / specialist / date / open questions: [to be completed]`] as const),
    ['Implementation and exceptions', 'Exception request and decision authority: [Process / role]\nCommunication, training and acknowledgement: [Plan / owner]\nRecords and retention basis: [Reviewed requirements]\nEffectiveness measure and review trigger: [Measure / trigger]'],
    ['Review and controlled release', `Requires Dreniak legal review.\nReview cycle: ${policy.review}\nSpecialist review questions and source records: [Open questions / reviewed references]\nLegal review / Director approval: [Pending]\nVersion / effective date / next review: [Pending]\nStatus: Draft; not adopted.`],
  ],
}));
