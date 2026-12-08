import { CHECKLIST_REFERENCES } from './checklists';
import { POLICY_REFERENCES } from './policies';
import { CATALOGUE_REFERENCES } from './catalogues';
import { REPORT_DEFINITIONS, REPORT_REFERENCE_RULES } from './reports';
import type { ReferenceEntry } from './types';
export { REFERENCE_VERSION, REFERENCE_NOTICE, referenceOutline } from './types';
export type { ReferenceEntry } from './types';

export const REFERENCE_LIBRARY: readonly ReferenceEntry[] = [
  ...CHECKLIST_REFERENCES.map((item): ReferenceEntry => ({
    id: item.id, title: item.title, kind: 'checklist', division: item.division, summary: item.purpose, owner: item.steps[0].ownerRole,
    lifecycle: ['Review template', 'Assign owner and due date', 'Record evidence', 'Verify completion'],
    sections: item.steps.map((step, index) => ({ heading: `${index + 1}. ${step.title}`, items: [`Owner role: ${step.ownerRole}`, `Evidence: ${step.evidence}`, `Due: ${step.due}`] })),
    source: 'Authored for the Dreniak showcase brief; proposed roles and due logic need owner confirmation.', status: 'Draft for review', ownerAccepted: false,
  })),
  ...POLICY_REFERENCES.map((item): ReferenceEntry => ({
    id: item.id, title: item.title, kind: 'policy', division: 'COR', summary: `Requires Dreniak legal review. ${item.purpose}`, owner: item.ownerRole,
    lifecycle: ['Draft', 'Legal review', 'Director approval', 'Publish', 'Acknowledge', 'Annual review'],
    sections: [
      { heading: 'Purpose and scope', items: [item.purpose, item.scope] }, { heading: 'Responsibilities', items: item.responsibilities },
      { heading: 'Proposed procedure', items: item.procedure },
      ...(item.jurisdictionNotes || []).map(note => ({ heading: note.split(' — ')[0], items: [note, 'Record reviewed source, specialist, date and open questions before adoption.'] })),
      { heading: 'Review and release', items: [item.review, 'Draft only. Legal review, Director approval, effective date and staff acknowledgement remain pending. The dedicated policy lifecycle is planned; current documents use their existing review/release controls.'] },
    ],
    source: 'Original Dreniak policy skeleton; owner and legal acceptance required.', status: 'Draft for review', ownerAccepted: false, documentTemplateId: item.id,
  })),
  ...CATALOGUE_REFERENCES,
  ...REPORT_DEFINITIONS.map((item): ReferenceEntry => ({
    id: item.id, title: item.title, kind: 'report', division: item.division, summary: item.calculation, owner: item.owner,
    lifecycle: ['Confirm definition', 'Verify sources', 'Apply permitted scope', 'Review exceptions', 'Authorise export'],
    sections: [{ heading: 'Proposed columns', items: item.columns }, { heading: 'Calculation', items: [item.calculation] }, { heading: 'Required evidence', items: [item.evidence] }, { heading: 'Execution and acceptance boundary', items: REPORT_REFERENCE_RULES }],
    source: 'Showcase reporting requirements and Amendment 1; report execution planned in batch 11.', status: 'Reference definition', ownerAccepted: false,
  })),
];
export function filterReferenceLibrary(query: string, kind = 'all', division = 'all'): readonly ReferenceEntry[] {
  const terms = query.trim().toLocaleLowerCase('en').split(/\s+/).filter(Boolean);
  return REFERENCE_LIBRARY.filter(item => (kind === 'all' || item.kind === kind) && (division === 'all' || item.division === division) && terms.every(term =>
    `${item.title} ${item.summary} ${item.owner} ${item.sections.flatMap(section => [section.heading, ...section.items]).join(' ')}`.toLocaleLowerCase('en').includes(term)));
}
export const referenceDraftKey = (profileId: string, id: string): string => `xelra-reference-draft:${profileId}:${id}`;
