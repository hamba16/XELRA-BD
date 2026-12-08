import { REFERENCE_VERSION } from './types';
/** Reference definitions only; selecting one prepares a draft, never a live run. */
export const CHECKLIST_REFERENCE_VERSION = REFERENCE_VERSION;
export type ChecklistKind = 'onboarding' | 'offboarding' | 'staff-audit' | 'site-incident' | 'quality' | 'appraisal' | 'project' | 'asset';
export interface ChecklistStep { readonly title: string; readonly ownerRole: string; readonly evidence: string; readonly due: string }
export interface ChecklistReference {
  readonly id: string; readonly title: string; readonly division: 'ENG' | 'AMG' | 'COR'; readonly kind: ChecklistKind;
  readonly purpose: string; readonly steps: readonly ChecklistStep[];
}
const step = (title: string, ownerRole: string, evidence: string, due: string): ChecklistStep => ({ title, ownerRole, evidence, due });
export const CHECKLIST_REFERENCES: readonly ChecklistReference[] = [
  { id: 'site-inspection-reporting', title: 'Site inspection and reporting', division: 'ENG', kind: 'project', purpose: 'Connect measured progress, workmanship and constraints to current drawings and accountable follow-up.', steps: [
    step('Prepare the inspection scope', 'Site engineer', 'Area, drawing revisions, test plan and previous open findings.', 'Before inspection.'),
    step('Inspect and record measurements', 'Site engineer', 'Dated location notes, permitted photos and measured quantities.', 'During inspection; before concealment.'),
    step('Separate defects, progress and hazards', 'Site engineer', 'Progress summary, defect references and urgent escalations.', 'Before report issue; hazards immediately.'),
    step('Review and assign follow-up', 'Project manager', 'Reviewed report; action owner, due date and closure criteria.', 'Before accepting the report.'),
    step('Verify actions and carry open findings forward', 'Quality lead', 'Reinspection evidence and explicit closure decisions.', 'At each agreed action deadline.'),
  ] },
  { id: 'material-testing-request', title: 'Material testing request', division: 'ENG', kind: 'quality', purpose: 'Preserve traceability from material batch through sample custody, test results and technical disposition.', steps: [
    step('Confirm material and test basis', 'Quality lead', 'Batch, intended use, specification and acceptance criteria.', 'Before sampling or release for use.'),
    step('Collect and label representative samples', 'Site engineer', 'Location/time, sampling method, sample labels and custody record.', 'At sampling.'),
    step('Request testing from the approved laboratory', 'Quality lead', 'Methods, sample receipt, handling and result-return date.', 'Before sample holding limits expire.'),
    step('Review results against criteria', 'Design engineer', 'Test report, criteria comparison and further tests if needed.', 'Before accepting affected material.'),
    step('Record release or rejection', 'Project manager', 'Authorised disposition linked to batch and non-conformance if needed.', 'Before work proceeds.'),
  ] },
  { id: 'variation-order', title: 'Variation order review', division: 'ENG', kind: 'project', purpose: 'Separate a proposed scope change from an authorised instruction and preserve its technical, programme and cost basis.', steps: [
    step('Capture change and originating instruction', 'Project manager', 'Baseline scope, proposed change, reason and source reference.', 'When identified; before treating as approved.'),
    step('Assess impacts and alternatives', 'Design engineer', 'Drawings, interfaces, safety, programme and option comparison.', 'Before decision pack.'),
    step('Check commercial basis and authority', 'Finance reviewer', 'Cost build-up, currency/FX basis, contract terms and required approvals.', 'Before submitting for decision.'),
    step('Record an explicit authorised decision', 'Independent approver', 'Approval/rejection, conditions and client authority where required.', 'Before changed work begins.'),
    step('Issue controlled revisions and verify delivery', 'Site engineer', 'Revised work information, acknowledgement and inspection evidence.', 'Before affected work and at completion.'),
  ] },
  { id: 'incident-near-miss', title: 'Incident or near-miss response', division: 'ENG', kind: 'site-incident', purpose: 'Prioritise assistance, preserve factual evidence and verify corrective controls without delaying emergency response.', steps: [
    step('Protect people and escalate', 'Site supervisor', 'Immediate protective actions and emergency notifications.', 'Immediately.'),
    step('Preserve facts and initial report', 'Safety lead', 'Time/location, factual account and restricted witness/photo references.', 'As soon as safe.'),
    step('Investigate causes and reporting needs', 'Safety lead', 'Sequence, contributing factors and specialist reporting review.', 'Within the agreed response window.'),
    step('Assign corrective actions and restart controls', 'Project manager', 'Owners, deadlines and authorised restart conditions.', 'Before affected work resumes.'),
    step('Verify controls and share lessons', 'Independent reviewer', 'Control checks, appropriate briefing and closure decision.', 'Before closure.'),
  ] },
  { id: 'non-conformance-corrective-action', title: 'Non-conformance and corrective action', division: 'ENG', kind: 'quality', purpose: 'Contain non-conforming work, agree a technical disposition and verify that corrective action is effective.', steps: [
    step('State the unmet requirement', 'Quality lead', 'Observed condition, location/batch and requirement reference.', 'When identified.'),
    step('Contain work and assess extent', 'Site supervisor', 'Hold/segregation and related work exposure checks.', 'Before use, concealment or handover.'),
    step('Agree cause and technical disposition', 'Design engineer', 'Cause analysis, authorised repair/rework and acceptance criteria.', 'Before corrective work.'),
    step('Complete correction and prevention', 'Site supervisor', 'Work record, revised method/control and team briefing.', 'By the agreed action date.'),
    step('Reinspect and verify effectiveness', 'Quality lead', 'Criteria checks and evidence of control effectiveness.', 'Before release and at follow-up review.'),
  ] },
  { id: 'staff-onboarding', title: 'Staff onboarding', division: 'COR', kind: 'onboarding', purpose: 'Prepare the confirmed role, assignment, equipment and induction before independent work.', steps: [
    step('Confirm role and joining arrangements', 'HR lead', 'Approved role, reporting line, start date and restricted document index.', 'Before start date.'),
    step('Approve role-scoped access', 'Line manager', 'System, division/project and temporary-access expiry request.', 'Before access is enabled.'),
    step('Prepare equipment and custody', 'Asset custodian', 'Condition, accessories and issue/return acknowledgement.', 'Before handover.'),
    step('Complete workplace and site induction', 'Line manager', 'Safety, information handling, role procedures and supervision plan.', 'Before unsupervised work.'),
    step('Verify sign-in and access boundaries', 'IT support', 'Approved access checked; no shared credentials recorded.', 'At first authorised use.'),
    step('Review readiness and outstanding items', 'HR lead', 'Manager check-in and missing evidence assigned to owners.', 'At agreed onboarding review.'),
  ] },
  { id: 'staff-offboarding-equipment-return', title: 'Staff offboarding and equipment return', division: 'COR', kind: 'offboarding', purpose: 'Coordinate handover, access removal and equipment recovery at the authorised departure time.', steps: [
    step('Confirm departure and accountable owners', 'HR lead', 'Authorised instruction, effective time and handover owner.', 'When departure is authorised.'),
    step('Transfer open work', 'Line manager', 'Task/decision list, document locations and receiving roles.', 'Before last working period where possible.'),
    step('Reassign approvals and delegations', 'Operations lead', 'Pending decisions, cover expiry and reassigned duties.', 'Before departure takes effect.'),
    step('Remove access and revoke sessions', 'IT support', 'Account, group and session revocation evidence.', 'At authorised effective time.'),
    step('Recover and inspect equipment', 'Asset custodian', 'Items/accessories, condition comparison and unresolved exceptions.', 'By agreed return date.'),
    step('Verify completion without hiding exceptions', 'HR lead', 'Handover, access and return checks; open follow-up owners.', 'Before offboarding closure.'),
  ] },
  { id: 'vehicle-equipment-booking', title: 'Vehicle or equipment booking', division: 'AMG', kind: 'asset', purpose: 'Allocate suitable equipment while retaining availability, competence, custody and condition evidence.', steps: [
    step('Define capability and booking window', 'Requesting supervisor', 'Work location, collection/return dates and responsible operator role.', 'Before request.'),
    step('Check suitability and service restrictions', 'Equipment coordinator', 'Availability, capacity, maintenance/calibration status and restrictions.', 'Before allocation.'),
    step('Confirm operator and release conditions', 'Team lead', 'Competence verification and approved site/route arrangements.', 'Before release.'),
    step('Record pre-use condition and custody', 'Operator', 'Condition, meter reading, defects and handover acknowledgement.', 'At collection; before use.'),
    step('Inspect return and refer defects', 'Asset custodian', 'Return time, meter, accessories and condition comparison.', 'Before next issue.'),
  ] },
  { id: 'site-visit-request', title: 'Site-visit request', division: 'ENG', kind: 'project', purpose: 'Arrange a purposeful visit with confirmed access, site safety and traceable outcomes.', steps: [
    step('Define objectives and required roles', 'Requesting lead', 'Purpose, site/work area, timing and participant roles.', 'Before request.'),
    step('Confirm host and site access', 'Site supervisor', 'Access, induction, controlled-area and photography restrictions.', 'Before visit confirmation.'),
    step('Approve practical arrangements', 'Project manager', 'Agenda, travel, required equipment and approval record.', 'Before related bookings.'),
    step('Complete arrival checks and observations', 'Visit lead', 'Site briefing, attendance and factual notes against objectives.', 'At arrival and during visit.'),
    step('Issue outcomes and follow-up', 'Visit lead', 'Visit note, separate decisions required, owners and due dates.', 'By agreed reporting date.'),
  ] },
  { id: 'tender-submission', title: 'Tender submission', division: 'ENG', kind: 'project', purpose: 'Coordinate eligibility, compliance, controlled review and evidence of timely submission.', steps: [
    step('Make an authorised bid/no-bid decision', 'Business development lead', 'Requirements, deadline/timezone, capability and decision rationale.', 'Before committing bid resources.'),
    step('Build compliance and clarification register', 'Tender coordinator', 'Document owners, questions and invitation addenda.', 'Before drafting; update for each addendum.'),
    step('Develop technical and commercial response', 'Technical lead', 'Method, programme, resources and independently checked cost basis.', 'By internal review deadline.'),
    step('Review pack and authorise submission', 'Tender approver', 'Completed compliance checks, resolved comments and approved versions.', 'Before external deadline.'),
    step('Submit and retain receipt', 'Tender coordinator', 'Submitted pack, channel, timestamp and acknowledgement.', 'Before published deadline.'),
  ] },
  { id: 'defects-liability-close-out', title: 'Defects-liability close-out', division: 'ENG', kind: 'project', purpose: 'Verify defect obligations and explicit close-out authority; elapsed time alone is not acceptance.', steps: [
    step('Confirm scope and relevant dates', 'Project manager', 'Contract requirements, completion record and defects register.', 'Before close-out inspection.'),
    step('Inspect outstanding and reported defects', 'Site engineer', 'Locations, photos, joint observations and responsibility assessment.', 'Within agreed inspection window.'),
    step('Agree rectification and access', 'Project manager', 'Actions, responsible parties, access and completion dates.', 'Before corrective work.'),
    step('Verify repairs and operating information', 'Quality lead', 'Reinspection, tests and updated maintenance records.', 'Before recommending closure.'),
    step('Record closure and financial hand-off', 'Authorised approver', 'Explicit decision, exceptions and retention-release review reference.', 'After required evidence is accepted.'),
  ] },
  { id: 'handover-practical-completion', title: 'Handover and practical completion', division: 'ENG', kind: 'project', purpose: 'Assemble completion evidence and distinguish a recommendation from authorised acceptance.', steps: [
    step('Confirm acceptance criteria and authority', 'Project manager', 'Requirements, inspection scope and acceptance roles.', 'Before requesting inspection.'),
    step('Inspect readiness and outstanding work', 'Quality lead', 'Tests, incomplete work, defects and restrictions on use.', 'Before recommendation.'),
    step('Check the handover document register', 'Document controller', 'As-builts, test reports, manuals and asset schedules.', 'Before handover review.'),
    step('Transfer knowledge and custody', 'Commissioning lead', 'Demonstrations, keys, limitations and receiving acknowledgement.', 'Before operational control transfers.'),
    step('Record acceptance and remaining obligations', 'Authorised approver', 'Dated decision and outstanding actions with owners/deadlines.', 'After evidence review.'),
  ] },
  { id: 'asset-condition-survey', title: 'Asset condition survey', division: 'AMG', kind: 'asset', purpose: 'Create an evidence-based condition baseline and prioritise investigation or intervention.', steps: [
    step('Agree scope and rating definitions', 'Asset manager', 'Asset boundaries, identifiers, method and rating criteria.', 'Before survey.'),
    step('Review history and safe access', 'Maintenance supervisor', 'Previous defects, service records and authorised isolation/access.', 'Before inspection.'),
    step('Record observed condition', 'Asset surveyor', 'Location, deterioration, photos, measurements and limitations.', 'During survey.'),
    step('Assess service impact and priority', 'Asset manager', 'Rating rationale, confidence, urgent risks and intervention options.', 'Before issue; urgent risks immediately.'),
    step('Review register changes and actions', 'Maintenance planner', 'Accepted condition update, work requests and review dates.', 'Before next planning cycle.'),
  ] },
  { id: 'asset-criticality-assessment', title: 'Asset criticality assessment', division: 'AMG', kind: 'asset', purpose: 'Assess consequences of asset failure separately from condition and maintenance urgency.', steps: [
    step('Confirm service and dependencies', 'Asset manager', 'Asset boundary, supported services and redundancy.', 'Before rating.'),
    step('Agree consequence criteria', 'Operations lead', 'Safety, service, environmental and recovery criteria.', 'Before scoring.'),
    step('Assess credible failure effects', 'Reliability engineer', 'Scenarios, existing controls and recovery constraints.', 'At assessment review.'),
    step('Review rating rationale independently', 'Asset manager', 'Assumptions, supporting evidence and acceptance decision.', 'Before reprioritising maintenance.'),
    step('Link to planning and review triggers', 'Maintenance planner', 'Approved priorities; triggers for failures or service changes.', 'After approval and at each trigger.'),
  ] },
  { id: 'preventive-maintenance', title: 'Preventive maintenance round', division: 'AMG', kind: 'asset', purpose: 'Verify planned maintenance and return-to-service evidence against accepted equipment requirements.', steps: [
    step('Confirm task and time/meter trigger', 'Maintenance planner', 'Asset, manufacturer basis, approved interval and scope.', 'Before scheduling.'),
    step('Prepare resources and work controls', 'Maintenance supervisor', 'Competence, parts/tools, operating agreement and permits.', 'Before taking out of service.'),
    step('Execute approved procedure', 'Maintenance technician', 'Tasks, readings, parts used and unexpected findings.', 'Within authorised work window.'),
    step('Verify function and authorise service', 'Maintenance supervisor', 'Functional checks, restrictions and release record.', 'Before normal operation resumes.'),
    step('Update history and next trigger', 'Maintenance planner', 'Work record, downtime, cost evidence and unresolved defects.', 'Before closure.'),
  ] },
  { id: 'calibration-control', title: 'Calibration and measuring-equipment control', division: 'AMG', kind: 'asset', purpose: 'Check measurement suitability and investigate previous work affected by unacceptable results.', steps: [
    step('Confirm required measurement scope', 'Quality lead', 'Instrument, range and approved acceptance criteria.', 'Before calibration request.'),
    step('Review status and provider capability', 'Calibration coordinator', 'Traceability, scope and replacement arrangements.', 'Before expiry or next required use.'),
    step('Track custody and calibration evidence', 'Calibration coordinator', 'Dispatch/receipt condition and provider report.', 'At transfer and report receipt.'),
    step('Assess results and prior measurements', 'Quality lead', 'Acceptance and impact assessment for unacceptable results.', 'Before further use.'),
    step('Control use status and next review', 'Asset custodian', 'Register/label update, next due basis and restrictions.', 'Before issue to user.'),
  ] },
  { id: 'property-inspection', title: 'Property inspection', division: 'AMG', kind: 'asset', purpose: 'Record fabric and service condition while respecting access agreements and occupant privacy.', steps: [
    step('Confirm scope and access', 'Property manager', 'Areas, occupancy constraints and previous findings.', 'Before inspection.'),
    step('Inspect fabric and shared areas', 'Property inspector', 'Location-based defects, water ingress and inaccessible areas.', 'During inspection.'),
    step('Review services and maintenance evidence', 'Facilities supervisor', 'Service observations, records and specialist referrals.', 'Before reporting readiness.'),
    step('Prioritise and authorise corrective work', 'Property manager', 'Severity, urgent escalation, owners and due dates.', 'Before action-plan issue.'),
    step('Verify repairs and outstanding limitations', 'Property inspector', 'Reinspection and updated condition evidence.', 'At action deadlines.'),
  ] },
  { id: 'lease-handover', title: 'Lease premises handover', division: 'AMG', kind: 'asset', purpose: 'Document physical condition and custody transfer without inventing tenancy obligations.', steps: [
    step('Confirm authorised handover scope', 'Property manager', 'Accepted lease reference, premises boundary and participants.', 'Before scheduling.'),
    step('Agree premises condition schedule', 'Property inspector', 'Room/fixture inventory, permitted photos and disagreements.', 'At joint inspection.'),
    step('Transfer keys and record meters', 'Facilities supervisor', 'Readings, access-device inventory and custody acknowledgement.', 'At physical transfer.'),
    step('Explain operation and outstanding work', 'Property manager', 'Guidance, reporting routes and agreed action owners/dates.', 'Before normal occupation.'),
    step('Record acknowledgement and exceptions', 'Property manager', 'Acknowledged record; unresolved items kept separately open.', 'At handover.'),
  ] },
  { id: 'supplier-onboarding-due-diligence', title: 'Supplier onboarding and due diligence', division: 'COR', kind: 'quality', purpose: 'Build a reviewed supplier record with proportionate checks and independent payment controls.', steps: [
    step('Define need and due-diligence scope', 'Procurement lead', 'Supply capability, business owner and risk-based checks.', 'Before collecting information.'),
    step('Collect required documents securely', 'Procurement coordinator', 'Document index, evidence references and gaps.', 'Before approval review.'),
    step('Review capability and declared conflicts', 'Procurement lead', 'References, quality/safety checks and unresolved findings.', 'Before recommendation.'),
    step('Verify payment evidence independently', 'Finance reviewer', 'Verification outcome in restricted storage; no bank details in notes.', 'Before payment-related use.'),
    step('Record scope, restrictions and independent payment owner', 'Procurement approver', 'Decision, supply scope, review triggers; supplier-adder cannot pay.', 'Before treating as approved.'),
  ] },
  { id: 'quarterly-site-staff-audit', title: 'Quarterly site staff compliance audit', division: 'COR', kind: 'staff-audit', purpose: 'Reconcile staffing, readiness and access; propose corrective action within 14 days and HR-verified closure.', steps: [
    step('Set audit scope and current roster', 'HR lead', 'Sites, audit date and authorised assignment roster.', 'Quarterly; before verification.'),
    step('Verify assignment and readiness', 'Site manager', 'Reporting lines, induction, competence and assignment validity.', 'During audit.'),
    step('Record staffing and access discrepancies', 'HR auditor', 'Findings, evidence and owners; urgent access concerns escalated.', 'Before issue of findings.'),
    step('Complete corrective actions', 'Action owner', 'Correction evidence and explicitly escalated dependencies.', 'Within 14 days; default pending confirmation.'),
    step('Verify corrections and approve closure', 'HR lead', 'Independent roster/access/readiness checks and decision.', 'After evidence submission; before closure.'),
  ] },
  { id: 'monthly-director-audit-log-review', title: 'Monthly Director audit-log review', division: 'COR', kind: 'quality', purpose: 'Review significant audit events and control exceptions while preserving append-only history.', steps: [
    step('Prepare period and event scope', 'Operations lead', 'Restricted report references; minimise personal information.', 'Monthly before Director review.'),
    step('Check coverage and integrity results', 'System administrator', 'Chain-check results, collection gaps and review limitations.', 'Before review pack.'),
    step('Review significant events', 'Director', 'Pay/role changes, approvals, confidential access/exports and deletions.', 'During monthly review.'),
    step('Assign remediation and investigation', 'Director', 'Owners, deadlines and evidence criteria; urgent issues escalated.', 'At review or immediately if urgent.'),
    step('Record review and verify follow-up', 'Operations lead', 'Acknowledgement and outcomes; original events unchanged.', 'After review and at action deadlines.'),
  ] },
  { id: 'backup-restore-drill', title: 'Backup and restore drill', division: 'COR', kind: 'quality', purpose: 'Gather recovery proof in isolation. A checklist does not itself establish backup or recovery acceptance.', steps: [
    step('Approve isolated drill scope', 'Operations lead', 'Runbook, backup reference, isolated target and recovery objectives.', 'Before backup access.'),
    step('Verify ciphertext and read-back', 'Backup custodian', 'Storage read-back and checksum; no keys or dump contents in report.', 'Before recovery.'),
    step('Restore into authorised isolated environment', 'Database administrator', 'Execution timings/errors; plaintext only on ephemeral storage.', 'During approved window.'),
    step('Validate data and access controls', 'Recovery reviewer', 'Consistency, allowed/denied reads and measured recovery objectives.', 'Before acceptance recommendation.'),
    step('Clean temporary material and obtain decision', 'Operations lead', 'Cleanup, protected evidence and explicit acceptance or unresolved failures.', 'Before drill closure.'),
  ] },
];

/** Preserve roles/evidence/due prompts inside the existing string-task engine. */
export function checklistTaskText(item: ChecklistStep): string {
  const value = `${item.title} | Owner: ${item.ownerRole} | Evidence: ${item.evidence} | Due: ${item.due}`;
  if (value.length > 300) throw Error('Reference task exceeds the existing checklist limit.');
  return value;
}
export function checklistDraft(reference: ChecklistReference): { p_title: string; p_kind: ChecklistKind; tasks: string } {
  return { p_title: reference.title, p_kind: reference.kind, tasks: reference.steps.map(checklistTaskText).join('\n') };
}
