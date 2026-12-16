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
    ['Inspection scope', 'Location: [site / area]\nInspection date: [date]\nScope and reference drawings: [references]'],
    ['Observations and evidence', 'Work inspected: [work package]\nObserved condition: [facts]\nPhoto, drawing and test references: [controlled references]'],
    ['Actions and review', 'Finding: [description]\nAction owner and due date: [owner / date]\nVerification needed: [evidence]\nReviewer: [assigned reviewer]'],
  ] },
  { id: 'engineering-progress', title: 'Engineering progress report', category: 'Engineering', type: 'RPT', description: 'Summarise delivery, milestones, constraints and decisions for a reporting period.', sections: [
    ['Reporting period', 'Period: [start / end]\nProject and work packages: [references]'],
    ['Progress against plan', 'Milestone: [name]\nPlanned / actual progress: [measured values and method]\nCompleted work and evidence: [details]'],
    ['Constraints and next steps', 'Constraint and impact: [details]\nDecision required: [decision / owner / due date]\nNext period activities: [activities]'],
  ] },
  { id: 'technical-query', title: 'Technical query / RFI', category: 'Engineering', type: 'FRM', description: 'Request a traceable clarification against a drawing, specification or site condition.', sections: [
    ['Reference and question', 'Drawing / specification revision: [reference]\nLocation and query: [precise question]\nSupporting evidence: [references]'],
    ['Impact and response needed', 'Schedule / scope impact: [assessment]\nResponse required by: [date]\nProposed options: [options for review]'],
    ['Response record', 'Respondent and response date: [to be completed]\nAuthorised clarification and reference: [to be completed]\nAffected documents / actions: [references]'],
  ] },
  { id: 'variation-assessment', title: 'Variation assessment', category: 'Engineering', type: 'VAR', description: 'Compare a proposed scope change with the approved baseline before a decision.', sections: [
    ['Change and authority', 'Baseline scope / revision: [reference]\nProposed change and reason: [details]\nRequest origin and date: [reference / date]'],
    ['Impact assessment', 'Technical and safety implications: [assessment]\nProgramme impact: [assessment]\nCost estimate, currency and source: [verified estimate / source]\nAlternatives: [options]'],
    ['Decision required', 'Recommendation and supporting evidence: [details]\nDecision owner: [authorised role]\nDecision / date / approval reference: [pending]'],
  ] },
  { id: 'engineering-handover', title: 'Engineering handover checklist', category: 'Engineering', type: 'FRM', description: 'Track as-built records, tests, outstanding work and handover evidence.', sections: [
    ['Handover scope', 'Project / work package: [reference]\nReceiving team: [team]\nTarget handover date: [date]'],
    ['Evidence checklist', '- [ ] As-built drawing register checked\n- [ ] Test and inspection records linked\n- [ ] Operation and maintenance information linked\n- [ ] Outstanding items recorded with owners'],
    ['Exceptions and acceptance', 'Outstanding item / owner / due date: [details]\nReceiving review and evidence: [reference]\nAcceptance decision and authority: [pending]'],
  ] },
  { id: 'asset-condition', title: 'Asset condition survey', category: 'Asset Management', type: 'RPT', description: 'Capture asset condition, evidence, service impact and recommended work.', sections: [
    ['Asset and survey', 'Asset reference and location: [reference / location]\nSurvey date and scope: [date / scope]\nAssessment method: [agreed method]'],
    ['Condition and risk', 'Component / observed condition: [findings]\nEvidence references: [photos / readings]\nService and safety impact: [assessment]'],
    ['Recommended work', 'Intervention and priority rationale: [details]\nOwner / target date: [owner / date]\nEstimate and source: [verified value / source]\nNext inspection: [date / trigger]'],
  ] },
  { id: 'maintenance-work-order', title: 'Maintenance work order', category: 'Asset Management', type: 'FRM', description: 'Plan work, record checks and capture completion evidence for an asset.', sections: [
    ['Work request', 'Asset / location: [reference]\nIssue and service impact: [details]\nRequested work and due date: [scope / date]'],
    ['Work preparation', 'Assigned team: [team]\nAccess, isolation and permit references: [verified references]\nParts / tools / estimate: [requirements]\nApproval reference: [pending]'],
    ['Completion record', 'Work performed and dates: [to be completed]\nTests and evidence: [references]\nOutstanding issues: [details]\nVerification and return-to-service authority: [pending]'],
  ] },
  { id: 'asset-custody', title: 'Asset custody handover', category: 'Asset Management', type: 'FRM', description: 'Document custody, condition, accessories and return arrangements.', sections: [
    ['Asset and custody', 'Asset identifier: [reference]\nCurrent / receiving custodian: [authorised references]\nHandover date and location: [date / location]'],
    ['Condition and contents', 'Condition at handover: [observations]\nAccessories and quantities: [list]\nEvidence references: [references]'],
    ['Responsibilities and return', 'Permitted use / operating instructions: [approved reference]\nReturn date or trigger: [details]\nAcknowledgements and exceptions: [pending]'],
  ] },
  { id: 'asset-disposal', title: 'Asset disposal recommendation', category: 'Asset Management', type: 'RPT', description: 'Compare retention, repair, transfer and disposal before authorisation.', sections: [
    ['Asset and reason', 'Asset reference: [reference]\nCondition / service history: [evidence]\nReason for review: [details]'],
    ['Options and evidence', 'Repair / transfer / disposal options: [comparison]\nValuation, currency, date and source: [verified reference]\nData removal / environmental requirements: [applicable reviewed requirements]'],
    ['Recommendation and decision', 'Recommendation: [reasoned proposal]\nDecision authority and evidence: [pending]\nCustody / register update / completion evidence: [to be completed after authorisation]'],
  ] },
  { id: 'director-decision', title: 'Director decision brief', category: 'Corporate & director', type: 'RPT', description: 'Present a decision, options, evidence and accountable follow-up.', sections: [
    ['Decision requested', 'Decision and deadline: [details]\nSponsor and scope: [role / scope]\nBackground and evidence: [references]'],
    ['Options and recommendation', 'Options and trade-offs: [comparison]\nFinancial, delivery and people implications: [assessment]\nRecommended option and rationale: [details]'],
    ['Decision record', 'Authorised decision and date: [pending]\nConditions / dissent / conflicts declared: [record]\nAction owner / due date / evidence: [details]'],
  ] },
  { id: 'management-minutes', title: 'Management meeting minutes', category: 'Corporate & director', type: 'MIN', description: 'Record agenda items, decisions, action owners and review of earlier actions.', sections: [
    ['Meeting details', 'Meeting / date / location: [details]\nChair and participants: [authorised names or roles]\nAgenda and source documents: [references]'],
    ['Discussion and decisions', 'Agenda item: [item]\nDiscussion summary: [facts]\nDecision and authority: [record]\nDeclared interests: [record]'],
    ['Action register', 'Action / owner / due date: [details]\nPrevious action status and evidence: [reference]\nMinutes review and next meeting: [details]'],
  ] },
  { id: 'policy-draft', title: 'Company policy draft', category: 'Corporate & director', type: 'POL', description: 'Structure a proposed policy with ownership, review and controlled release details.', sections: [
    ['Purpose and scope', 'Purpose: [objective]\nPeople / activities covered: [scope]\nPolicy owner: [role]'],
    ['Policy and procedure', 'Requirements: [proposed wording for review]\nResponsibilities and process: [steps]\nExceptions and escalation: [process]\nSupporting approved references: [references]'],
    ['Review and release', 'Reviewers and required specialist review: [roles]\nApproval / effective date / next review: [pending]\nCommunication and acknowledgement plan: [details]'],
  ] },
  { id: 'risk-register-review', title: 'Risk register review', category: 'Corporate & director', type: 'RPT', description: 'Review risks, controls, evidence and decisions using the organisation’s agreed method.', sections: [
    ['Review scope', 'Period / business area: [scope]\nRisk method and criteria: [approved reference]'],
    ['Risk assessment', 'Risk / cause / consequence: [details]\nCurrent controls and evidence: [references]\nAssessment using agreed criteria: [assessment]\nOwner and treatment: [details]'],
    ['Escalation and follow-up', 'Decision needed / authority: [details]\nAction / due date / verification: [details]\nNext review: [date / trigger]'],
  ] },
  { id: 'supplier-quotation', title: 'Supplier quotation comparison', category: 'Finance', type: 'QTN', description: 'Compare supplier scope, price sources, exclusions and delivery terms.', sections: [
    ['Requirement', 'Request / project reference: [reference]\nRequired scope and evaluation criteria: [details]'],
    ['Comparable quotations', 'Supplier / quotation reference / validity: [details]\nIncluded scope and exclusions: [details]\nCurrency / quoted amount / applicable tax treatment source: [verified details]\nDelivery and payment terms: [quoted terms]'],
    ['Recommendation', 'Comparison and conflicts declared: [record]\nRecommended supplier and reason: [details]\nApproval reference: [pending]'],
  ] },
  { id: 'purchase-order', title: 'Purchase order draft', category: 'Finance', type: 'PO', description: 'Prepare order details from an authorised requisition and reviewed supplier quote.', sections: [
    ['Order references', 'Requisition / approval / quotation references: [verified references]\nSupplier and delivery location: [approved details]'],
    ['Order lines', 'Description / quantity / unit / unit price / currency: [verified details]\nTax treatment and supporting authority: [reviewed source]\nDelivery / payment terms: [approved terms]'],
    ['Checks before issue', '- [ ] Scope and totals checked\n- [ ] Budget and approval references verified\n- [ ] Supplier and delivery details verified\nAuthorised issue record: [pending]'],
  ] },
  { id: 'invoice-check', title: 'Invoice review checklist', category: 'Finance', type: 'FRM', description: 'Match an invoice to approved orders and receipt evidence before a payment decision.', sections: [
    ['Source records', 'Invoice / supplier / project references: [references]\nPurchase order / contract / delivery evidence: [references]'],
    ['Verification', '- [ ] Supplier details verified through the approved process\n- [ ] Quantities and prices matched\n- [ ] Receipt of goods or services evidenced\n- [ ] Tax treatment checked against an approved source\n- [ ] Duplicate invoice check completed'],
    ['Exceptions and routing', 'Mismatch and resolution: [details]\nVerified currency / amount / due date: [details]\nReviewer and approval reference: [pending]\nPayment status evidence: [reference, if separately confirmed]'],
  ] },
  { id: 'expense-evidence', title: 'Expense evidence cover sheet', category: 'Finance', type: 'FRM', description: 'Organise receipts, business purpose and coding for an expense request.', sections: [
    ['Claim details', 'Claimant reference / period / project: [references]\nBusiness purpose: [details]'],
    ['Expense lines and evidence', 'Date / description / currency / amount: [actual receipt details]\nReceipt reference: [reference]\nAccount / cost allocation: [approved coding]\nMissing evidence or exceptions: [details]'],
    ['Submission checks', '- [ ] Receipts match claimed lines\n- [ ] Duplicates and advances checked\n- [ ] Required authorisation linked\nRequest / reviewer reference: [pending]'],
  ] },
  { id: 'onboarding-checklist', title: 'Employee onboarding checklist', category: 'HR', type: 'FRM', description: 'Coordinate onboarding responsibilities, access requests and completion evidence.', sections: [
    ['Onboarding plan', 'Employee reference / role / division: [authorised references]\nStart date / manager / coordinator: [details]'],
    ['Required actions', '- [ ] Approved engagement documentation recorded securely\n- [ ] Equipment and workspace assigned\n- [ ] Access requests approved for the role\n- [ ] Required induction and policy acknowledgements scheduled\n- [ ] Initial objectives and check-in agreed'],
    ['Completion and exceptions', 'Task / owner / due date / evidence: [details]\nOutstanding actions and escalation: [details]\nManager review: [pending]'],
  ] },
  { id: 'offboarding-checklist', title: 'Employee offboarding checklist', category: 'HR', type: 'FRM', description: 'Coordinate knowledge transfer, access closure and return of company property.', sections: [
    ['Plan and authority', 'Employee reference / manager: [authorised references]\nEffective date and approved instruction: [reference]\nCoordinator: [role]'],
    ['Required actions', '- [ ] Work and records transferred to the authorised owner\n- [ ] Asset return and condition recorded\n- [ ] Access closure scheduled and verified\n- [ ] Outstanding obligations referred to the authorised team\n- [ ] Retention and contact instructions confirmed'],
    ['Completion evidence', 'Task / owner / date / evidence: [details]\nExceptions and follow-up: [details]\nAuthorised closure review: [pending]'],
  ] },
  { id: 'performance-review', title: 'Performance review outline', category: 'HR', type: 'FRM', description: 'Record agreed objectives, evidence, feedback and a development plan.', sections: [
    ['Review context', 'Employee reference / reviewer / period: [authorised references]\nAgreed objectives and assessment method: [references]'],
    ['Evidence and discussion', 'Objective / evidence / outcome: [details]\nEmployee feedback: [record]\nStrengths and development needs: [evidence-based observations]'],
    ['Agreed plan', 'Objective / support / owner / review date: [details]\nComments or disagreement: [record]\nAcknowledgement and follow-up: [pending]'],
  ] },
  { id: 'leave-handover', title: 'Leave handover note', category: 'HR', type: 'FRM', description: 'Prepare coverage and open actions alongside the separate leave approval request.', sections: [
    ['Coverage period', 'Leave request reference / dates: [reference / dates]\nManager and agreed cover: [roles]\nApproval reference: [pending]'],
    ['Open work', 'Work item / current status / next action: [details]\nCover owner and deadline: [details]\nControlled document references: [references]'],
    ['Escalation and return', 'Urgent decisions and escalation route: [roles]\nReturn handover and review: [date / details]'],
  ] },
  { id: 'client-transmittal', title: 'Client document transmittal', category: 'External collaboration', type: 'LTR', description: 'List the exact released revisions shared with an authorised recipient.', sections: [
    ['Transmittal details', 'Project / recipient / purpose: [approved references]\nTransmittal date: [date]'],
    ['Document register', 'Document number / title / revision / release reference: [verified details]\nPurpose of issue: [information / review / other approved purpose]\nRecipient access authorisation: [verified reference]'],
    ['Response and follow-up', 'Response required / due date: [details]\nSender and acknowledgement reference: [pending]\nShare through the authorised document channel; do not include private storage URLs.'],
  ] },
  { id: 'contractor-method', title: 'Contractor method statement outline', category: 'External collaboration', type: 'RPT', description: 'Request a contractor’s work sequence, controls, responsibilities and review evidence.', sections: [
    ['Scope and interfaces', 'Contractor / project / work package: [approved references]\nWork area and interfaces: [details]\nApplicable approved drawings and requirements: [references]'],
    ['Method and controls', 'Sequence / resources / supervision: [proposed details]\nHazards and control measures: [competent assessment]\nPermit, inspection and emergency arrangements: [verified references]'],
    ['Review and authorisation', 'Required reviewers and comments: [record]\nAuthorisation to proceed reference: [pending]\nChange control and briefing evidence: [references]'],
  ] },
  { id: 'external-audit-finding', title: 'External audit finding', category: 'External collaboration', type: 'RPT', description: 'Record objective evidence, the applicable criterion and a requested management response.', sections: [
    ['Audit scope', 'Engagement / authorised scope / period: [references]\nFinding reference and reviewer: [references]'],
    ['Criterion and evidence', 'Applicable criterion: [verified source]\nObjective evidence: [authorised references]\nObserved gap and impact: [facts]\nClassification under the agreed method: [classification]'],
    ['Response and follow-up', 'Management response: [pending]\nAction / owner / due date: [pending]\nFollow-up evidence and closure authority: [pending]'],
  ] },
  { id: 'client-meeting', title: 'Client coordination minutes', category: 'External collaboration', type: 'MIN', description: 'Capture shared delivery issues, decisions and actions within the authorised project scope.', sections: [
    ['Meeting details', 'Project / date / participants: [authorised references]\nAgenda and shared records: [references]'],
    ['Discussion and decisions', 'Item / current position / evidence: [details]\nDecision and authorised decision-maker: [record]\nScope change references: [references, if any]'],
    ['Actions and circulation', 'Action / owner / due date: [details]\nRecipients and approval to circulate: [verified scope]\nReview comments / next meeting: [details]'],
  ] },
  ...DIVISION_DOCUMENT_TEMPLATES,
  ...POLICY_DOCUMENT_TEMPLATES,
];

export const DOCUMENT_EXCERPT_BYTES = 4096;

export function templateOutline(template: DocumentTemplate): string {
  return `# ${template.title}\n\nDreniak Limited\nStatus: Draft for review\nDocument number: [assigned when the document draft is created]\nNumbering: DRN-[division]-[project]-[type]-[sequence]-R[revision]\nProject / division: [select the authorised scope]\nRegion and confidentiality: [verified scope / classification]\nRevision / issue date: [revision / date]\n\n${completionSections(template).map(([heading, prompts]) => `## ${heading}\n\n${prompts}`).join('\n\n')}\n`;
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
