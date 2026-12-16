# Branded document generation

The document catalogue and operating-reference library produce editable Dreniak Limited DOCX files. Open Documents, choose Browse templates, then Preview and edit. The content editor retains existing saved outlines; headings, lists and tables become native Word structures. Download blank resources or the current edited document. Reference resources offer Preview working copy and Download working copy.

The actual templates use purpose-specific working records: inspection findings, measured progress, quotation comparisons, order lines, custody records, action registers and other schedules appropriate to each document. Compact document-control fields and a preparation/review block replace the repeated generic completion pages. Policy drafts retain their subject-specific procedures and add responsibility, implementation and review records. Document numbers, verified facts, contractual terms, statutory treatment and approval decisions remain for the authorised workflow and responsible reviewers.

Existing saved working copies are preserved. Reset to latest template requires confirmation before replacing edited content; Download blank always uses the current template. Table rows can be duplicated when completing the Word file. Placeholder fields intentionally remain blank rather than inventing records.

The full working copy is separate from the database excerpt. Full content is bounded to 256 KB. Short documents can still populate the excerpt directly; larger documents receive an explicit catalogue summary within the unchanged 4 KB limit. The complete content remains in profile/template-scoped local draft storage and the DOCX download. Download full branded DOCX is also available from the metadata composer. Attach the resulting file to the numbered draft through the existing document-file controls before review; generating a file does not upload, approve, publish or grant access.

Financial, journal, payslip and reconciliation exports default to branded Word reports. Their format control retains the original machine-readable CSV data option. Sample-role document downloads use the same branded DOCX generator and retain their explicit fictional-sample label. Private uploaded originals and immutable audit JSON exports are delivered unchanged.

## Implementation

- `apps/web/src/document-content.ts` supplies the bounded text-to-document model, including labelled fields, checked/unchecked items and distinct tables/lists separated by blank lines. HTML is treated as literal text; escaped pipes remain inside table cells.
- `apps/web/src/document-docx.ts` writes native headings, lists and tables, with proportional column widths, numeric alignment, expanding rows, repeating table headers, a Dreniak logo header and page/total-page footer. Normal form rows and signer fields stay together; long edited rows may flow across pages. Wide report tables use landscape A4 pages. No document-generation dependency or conversion service is added to the application.
- `apps/web/src/DocumentPreview.tsx` renders the same content model with accessible headings and tables. This is a content preview; Word determines final pagination and font substitution.
- `apps/web/src/template-completeness.ts` adds compact preparation, review and issue fields without repeating the template's working sections or adding invented records or legal conclusions.
- `apps/web/src/ReportExport.tsx` shares DOCX and explicit CSV export controls across Finance.

The Dreniak artwork is copied from DreniakSite's existing `public/brand/logo-light.svg`. `apps/web/public/brand/dreniak-document.svg` retains that source; `apps/web/public/brand/dreniak-document.png` is its deterministic browser rasterisation for Word compatibility. The logo is loaded from the application's own origin and embedded in the DOCX. Missing or invalid branding fails the download with a retryable error. Headers and footers identify Dreniak Limited; no addresses, company registration numbers, contact details or signatures are invented.

## Verification boundary

Tests cover every catalogue template and reference resource, ZIP CRCs, XML parsing, relationships, branding, native structures, Unicode preservation, escaping, content limits, profile isolation, long-document summary separation, retries and CSV compatibility. Browser checks cover preview, editing, download and metadata creation without live authentication.

Every catalogue template was exported, rendered locally with LibreOffice and inspected page by page. The review checks branded headers and page totals, readable fields and tables, page margins, signature space and short trailing pages. A populated table with a long row also exercises continuation, repeated headers and preservation of the final record. Rendered evidence and the template/page manifest are held under `.validation/template-review/`.

Microsoft Word previously opened representative packages, but its PDF exporter stalled on this host. The final pagination evidence therefore comes from LibreOffice; Microsoft Word, different installed fonts and edited content can reflow pages. Browser previews remain content previews, and local export checks do not establish hosted file-delivery acceptance or policy adoption.

The production JavaScript cap is 280 KiB following explicit owner approval on 16 December 2026. The strict size, credential and development-code build checks remain enforced. The owner-requested exclusions for `docs/STATE.md` and `docs/CLIENT_DELIVERY_IMPLEMENTATION.md` remain unchanged.
