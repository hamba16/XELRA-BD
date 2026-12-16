import type { DocumentTemplate } from './document-templates';

/** Keep controls proportionate: the working record comes first, without a second generic report. */
export function completionSections(template: DocumentTemplate): DocumentTemplate['sections'] {
  return [
    ...template.sections,
    ['Preparation and review', '| Prepared by / signature / date | Reviewed by / signature / date |\n| --- | --- |\n| [Name / role / date when signed] | [Name / role / date when signed] |\n\nIssue / approval reference: [Pending authorised workflow decision]\nRecipients / classification: [Approved scope]'],
  ];
}
