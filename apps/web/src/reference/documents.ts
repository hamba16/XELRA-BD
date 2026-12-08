import type { DocumentTemplate } from '../document-templates';
import { POLICY_REFERENCES } from './policies';

type Sections = DocumentTemplate['sections'];
const document = (id: string, title: string, category: DocumentTemplate['category'], type: DocumentTemplate['type'], description: string, sections: Sections): DocumentTemplate => ({ id, title, category, type, description, sections });
export const DIVISION_DOCUMENT_TEMPLATES: readonly DocumentTemplate[] = [
  document('material-test-report', 'Material test report', 'Engineering', 'RPT', 'Trace sample custody, methods, calibrated equipment and technical disposition.', [
    ['Sample and specification', 'Material / batch / location: [references]\nSample IDs and custody: [record]\nSpecification and acceptance criteria: [clause]'],
    ['Method and results', 'Laboratory / method / date: [verified details]\nInstrument and calibration evidence: [reference]\nResults with units and uncertainty: [measurements]\nDeviations from method: [record]'],
    ['Technical disposition', 'Comparison to criteria: [assessment]\nLimitations and further investigation: [details]\nAuthorised release / reject / hold decision: [pending]'],
  ]),
  document('site-diary', 'Site diary', 'Engineering', 'RPT', 'A factual daily record of work, measurements, instructions and constraints, ready for field capture.', [
    ['Daily context', 'Project / date / work fronts: [references]\nWeather and access conditions: [observations]\nSupervision roles present: [authorised details]'],
    ['Work and evidence', 'Work performed / location / measured quantity / unit: [facts]\nPlant, materials and approved time records: [references]\nPhotos and inspection/test records: [links]\nInstructions received and authority: [references]'],
    ['Constraints and follow-up', 'Delay / hazard / defect: [facts]\nAction owner and deadline: [details]\nPrepared / reviewed: [roles and dates]\nOffline evidence sync status: [verified status]'],
  ]),
  document('site-instruction', 'Site instruction', 'Engineering', 'LTR', 'Issue a controlled instruction tied to contractual authority and current drawings.', [
    ['Instruction basis', 'Project / location / contract clause: [references]\nOriginating query or observation: [reference]\nIssuer authority: [verified mandate]'],
    ['Required work', 'Instruction and limits: [precise scope]\nDrawing / specification revisions: [references]\nHold points, inspection and completion criteria: [requirements]'],
    ['Acknowledgement and change control', 'Recipient acknowledgement: [pending]\nScope, programme or value change: [refer to variation review]\nCompletion evidence and reviewer: [pending]\nDo not infer variation approval from acknowledgement.'],
  ]),
  document('snag-list', 'Snag list', 'Engineering', 'FRM', 'Track location-specific outstanding work through reinspection and closure.', [
    ['Inspection basis', 'Project / area / inspection date: [details]\nCompletion criteria and drawing revisions: [references]'],
    ['Outstanding items', 'Item / location / requirement / observed defect: [facts]\nEvidence / priority / responsible party / due date: [references]\nRestriction on use or handover: [authorised decision]'],
    ['Verification and closure', 'Correction evidence and reinspection date: [details]\nReviewer and accepted closure: [pending]\nUnresolved item and escalation: [details]'],
  ]),
  document('completion-certificate', 'Completion certificate draft', 'Engineering', 'CRT', 'Prepare a completion recommendation for the authorised certifier; an outline is never a certificate.', [
    ['Authority and scope', 'Contract / works / completion criteria: [references]\nAuthorised certifier and appointment: [verified details]\nInspection date and participants: [record]'],
    ['Evidence schedule', 'Accepted tests and inspections: [references]\nAs-builts / manuals / asset schedules: [references]\nIncomplete items, defects and use restrictions: [explicit list]'],
    ['Certification decision', 'Recommendation and conditions: [reviewed proposal]\nAuthorised certification / date / signature: [pending]\nDefects obligations and financial hand-off: [contract reference]\nDraft only until validly authorised.'],
  ]),
  document('design-review-record', 'Design review record', 'Engineering', 'RPT', 'Capture independent technical checks, interfaces, departures and close-out.', [
    ['Review basis', 'Design package and revision: [references]\nDesign criteria, assumptions and applicable standards: [approved basis]\nReview scope and independent competence: [roles]'],
    ['Review findings', 'Calculation / drawing / interface reference: [location]\nFinding, significance and proposed response: [details]\nDeparture and approval requirement: [reference]'],
    ['Resolution and release', 'Designer response and revised evidence: [references]\nChecker verification: [pending]\nOpen issues / restrictions / release authority: [decision]\nReview does not replace statutory approvals.'],
  ]),
  document('engineering-method-statement', 'Engineering method statement', 'Engineering', 'RPT', 'Define a practical work sequence with safety controls, quality hold points and evidence.', [
    ['Scope and prerequisites', 'Work package / location / current drawings: [references]\nCompetence, equipment, access and materials: [requirements]\nAuthorised work controls: [references]'],
    ['Sequence and controls', 'Step / responsible role / hazard / control: [procedure]\nInspection and test hold points: [criteria]\nEnvironmental and public-interface measures: [reviewed requirements]'],
    ['Completion and contingency', 'Acceptance evidence and reviewer: [details]\nUnexpected conditions / stop-work route: [procedure]\nBriefing record / approval / revision: [pending]'],
  ]),
  document('asset-register-extract', 'Asset register extract', 'Asset Management', 'RPT', 'Describe a controlled asset-data extract with scope, confidence and data provenance.', [
    ['Extract scope', 'Portfolio / class / location / as-of date: [filters]\nAuthorised audience and access basis: [details]\nSource register and extract version: [reference]'],
    ['Data schedule', 'Asset ID / hierarchy / class / location / custodian: [verified rows]\nCondition / survey date / confidence / source: [fields]\nCriticality / restrictions / maintenance reference: [fields]'],
    ['Quality and stewardship', 'Missing or uncertain values: [explicit gaps]\nValidation method and owner: [details]\nReconciliation actions and next review: [plan]'],
  ]),
  document('asset-condition-report', 'Asset condition assessment report', 'Asset Management', 'RPT', 'Turn field observations into supported condition ratings and intervention priorities.', [
    ['Survey basis', 'Scope / asset hierarchy / rating definitions: [agreed basis]\nMethod / date / competence / access limitations: [details]'],
    ['Condition findings', 'Asset / observation / measurement / photo: [evidence]\nCondition rating and confidence: [rationale]\nService implications and urgent restrictions: [reviewed assessment]'],
    ['Intervention plan', 'Repair / monitor / investigate options: [comparison]\nPriority, owner, due date and acceptance: [plan]\nRegister update and assurance review: [references]'],
  ]),
  document('lifecycle-cost-summary', 'Lifecycle cost model summary', 'Asset Management', 'RPT', 'Make cost assumptions and option sensitivities transparent without presenting estimates as commitments.', [
    ['Model scope and basis', 'Asset / service level / study horizon: [agreed basis]\nPrice date / currency / captured rates: [sources]\nDiscount, escalation and residual assumptions: [owner-reviewed inputs]'],
    ['Options and costs', 'Do-minimum and intervention options: [scope]\nCapital / operation / maintenance / renewal / disposal: [sourced estimates]\nTiming and present-value method: [documented formula]'],
    ['Sensitivity and decision', 'Demand, cost, life and rate scenarios: [results]\nUncertainty and exclusions: [limitations]\nPreferred option / rationale / decision owner: [pending]\nEstimates require review before commitment.'],
  ]),
  document('asset-business-case', 'Infrastructure business case outline', 'Asset Management', 'RPT', 'Connect service need, options, affordability, procurement and measurable benefits.', [
    ['Strategic need and baseline', 'Service problem / evidence / stakeholders: [facts]\nObjectives and do-minimum baseline: [agreed measures]'],
    ['Options and delivery', 'Longlist and shortlist criteria: [rationale]\nLifecycle cost, benefit evidence and risks: [sources]\nAffordability, funding and procurement options: [reviewed assumptions]'],
    ['Recommendation and assurance', 'Preferred option and sensitivities: [assessment]\nDelivery responsibilities, decision gates and benefits measures: [plan]\nIndependent review and approval: [pending]'],
  ]),
  document('asset-risk-assessment', 'Asset risk assessment', 'Asset Management', 'RPT', 'Record failure consequences, controls and justified residual-risk decisions.', [
    ['Asset and service context', 'Asset / service / dependencies / redundancy: [references]\nAssessment criteria and participants: [approved method]'],
    ['Risk schedule', 'Failure mode / cause / consequence: [scenario]\nExisting controls and evidence: [references]\nInherent and residual likelihood / consequence: [rationale]'],
    ['Treatment and acceptance', 'Action / owner / target date / interim control: [plan]\nResidual risk acceptance authority: [pending]\nReview trigger and next date: [details]'],
  ]),
  document('asset-procurement-cover', 'Asset procurement package cover', 'Asset Management', 'RPT', 'Index scope, performance requirements, evidence and approvals for procurement readiness.', [
    ['Procurement scope', 'Business case / service outcome / assets: [references]\nProcurement strategy and authority: [approved basis]'],
    ['Package index', 'Specification, drawings, quantities and performance criteria: [controlled versions]\nEvaluation method, risks and proposed contract approach: [reviewed references]\nData handover and assurance obligations: [requirements]'],
    ['Readiness checks', 'Completeness, interfaces and independent checks: [evidence]\nOpen issues / owner / due date: [actions]\nAuthorised issue decision: [pending]'],
  ]),
  document('assurance-cycle-report', 'Assurance cycle report', 'Asset Management', 'RPT', 'Show what was checked, what remains uncertain and who accepted corrective evidence.', [
    ['Assurance mandate', 'Portfolio / period / mandate / criteria: [references]\nReviewer independence and sampling basis: [details]'],
    ['Findings and evidence', 'Test / source / finding / consequence: [facts]\nCoverage and limitations: [explicit gaps]\nAgreed actions, owners and deadlines: [plan]'],
    ['Verification and next cycle', 'Corrective evidence and independent verification: [references]\nOpen findings and escalation: [record]\nConclusion, acceptance authority and next review: [pending]'],
  ]),
  document('lease-summary', 'Lease summary', 'Asset Management', 'RPT', 'Index signed lease terms and exceptions without creating or interpreting legal rights.', [
    ['Source and premises', 'Executed lease / amendments / parties / unit: [verified references]\nPrepared by and legal review: [pending]'],
    ['Term and financial schedule', 'Commencement / expiry / break clauses / notice dates: [source clauses]\nRent / currency / escalation / deposit / service charge: [verified terms]\nResponsibilities, restrictions and insurance: [clause references]'],
    ['Actions and review', 'Ambiguous terms for legal review: [questions]\nRenewal reminders and accountable owner: [plan]\nSummary checked against signed source: [pending]'],
  ]),
  document('valuation-note', 'Valuation note', 'Asset Management', 'RPT', 'Capture the purpose, basis, date and limitations of a valuation for qualified review.', [
    ['Instruction and basis', 'Asset / interest / purpose / intended audience: [details]\nValuation date, basis and competent valuer: [verified instruction]'],
    ['Evidence and method', 'Inspection scope, source evidence and limitations: [details]\nMethod, assumptions and currency/rate basis: [reviewed inputs]\nSupporting calculation and sensitivity: [reference]'],
    ['Conclusion and restrictions', 'Reviewed value and uncertainty: [authorised evidence]\nUse restrictions, conflicts and specialist sign-off: [pending]\nThis draft is not a statutory valuation.'],
  ]),
  document('portfolio-review-pack', 'Portfolio review pack', 'Asset Management', 'RPT', 'Bring service performance, risk, costs and investment choices into one accountable review.', [
    ['Portfolio and period', 'Scope / operating regions / reporting date: [filters]\nService objectives and data coverage: [basis]'],
    ['Performance and choices', 'Condition / criticality / backlog / service measures: [verified evidence]\nBudget, actual, forecast and currency/rate date: [sources]\nIntervention options and business cases: [references]'],
    ['Decisions and assurance', 'Priority, affordability, risk and rationale: [review]\nDecision owner / action / date: [pending]\nEvidence gaps and next assurance cycle: [plan]'],
  ]),
];

export const POLICY_DOCUMENT_TEMPLATES: readonly DocumentTemplate[] = POLICY_REFERENCES.map(policy => ({
  id: policy.id, title: policy.title, category: 'Policy drafts', type: 'POL', description: `Draft · requires Dreniak legal review. ${policy.purpose}`,
  sections: [
    ['Purpose and scope', `${policy.purpose}\nScope: ${policy.scope}\nPolicy owner: [confirm ${policy.ownerRole}]`],
    ['Responsibilities', policy.responsibilities.map(item => `- ${item}`).join('\n')],
    ['Proposed procedure', policy.procedure.map((item, index) => `${index + 1}. ${item}`).join('\n')],
    ...(policy.jurisdictionNotes || []).map(note => [note.split(' — ')[0], `${note}\nReviewed source / specialist / date / open questions: [to be completed]`] as const),
    ['Review and controlled release', `Review cycle: ${policy.review}\nRequires Dreniak legal review.\nLegal review / Director approval / version / effective date: [pending]\nStaff acknowledgement and next annual review: [pending]\nStatus: Draft; not adopted.`],
  ],
}));
