/** Authored reference content only: never identities, permissions or live records. */
export const REFERENCE_VERSION = '2026-12-08.1';
export const REFERENCE_NOTICE = 'Reference content · defaults pending Dreniak confirmation. Adapt to the contract, site and accepted company procedures before use.';
export type ReferenceDivision = 'ENG' | 'AMG' | 'COR';
export interface ReferenceSection { readonly heading: string; readonly items: readonly string[] }
export interface ReferenceEntry {
  readonly id: string;
  readonly title: string;
  readonly kind: 'checklist' | 'policy' | 'catalogue' | 'report';
  readonly division: ReferenceDivision;
  readonly summary: string;
  readonly owner: string;
  readonly lifecycle: readonly string[];
  readonly sections: readonly ReferenceSection[];
  readonly source: string;
  readonly documentTemplateId?: string;
  readonly status: 'Draft for review' | 'Reference definition';
  readonly ownerAccepted: false;
}
export function referenceOutline(entry: ReferenceEntry): string {
  return `# ${entry.title}\n\nStatus: ${entry.status}\nVersion: ${REFERENCE_VERSION}\nOwner acceptance: pending\nDivision: ${entry.division}\nOwner role: ${entry.owner}\n\n${REFERENCE_NOTICE}\n\n${entry.summary}\n\nLifecycle: ${entry.lifecycle.join(' → ')}\n\n${entry.sections.map(section => `## ${section.heading}\n\n${section.items.map(item => `- ${item}`).join('\n')}`).join('\n\n')}\n\nSource: ${entry.source}\n`;
}
