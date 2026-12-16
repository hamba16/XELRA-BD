# Branded document generation

The document catalogue and operating-reference library produce editable Dreniak Limited DOCX files. Open Documents, choose Browse templates, then Preview and edit. The content editor retains existing saved outlines; headings, lists and tables become native Word structures. Download blank resources or the current edited document. Reference resources offer Preview working copy and Download working copy.

Every template retains its original subject-specific sections and adds a completion brief, discipline-specific checks, an evidence schedule, actions and exceptions, and preparation/review/issue fields. These are editable drafting resources: document numbers, verified facts, contractual terms, statutory treatment and approval decisions remain for the authorised workflow and responsible reviewers.

The full working copy is separate from the database excerpt. Full content is bounded to 256 KB. Short documents can still populate the excerpt directly; larger documents receive an explicit catalogue summary within the unchanged 4 KB limit. The complete content remains in profile/template-scoped local draft storage and the DOCX download. Download full branded DOCX is also available from the metadata composer. Attach the resulting file to the numbered draft through the existing document-file controls before review; generating a file does not upload, approve, publish or grant access.

Financial, journal, payslip and reconciliation exports default to branded Word reports. Their format control retains the original machine-readable CSV data option. Sample-role document downloads use the same branded DOCX generator and retain their explicit fictional-sample label. Private uploaded originals and immutable audit JSON exports are delivered unchanged.

## Implementation

- `apps/web/src/document-content.ts` supplies the bounded text-to-document model. HTML is treated as literal text.
- `apps/web/src/document-docx.ts` writes a standards-based OOXML package with native headings, lists, tables, repeating table headers, a Dreniak logo header and a branded page-number footer. Wide report tables use landscape A4 pages. No document-generation dependency or conversion service is added.
- `apps/web/src/DocumentPreview.tsx` renders the same content model with accessible headings and tables. This is a content preview; Word determines final pagination and font substitution.
- `apps/web/src/template-completeness.ts` adds the common controls and category-specific completion guidance without adding invented records or legal conclusions.
- `apps/web/src/ReportExport.tsx` shares DOCX and explicit CSV export controls across Finance.

The Dreniak artwork is copied from DreniakSite's existing `public/brand/logo-light.svg`. `apps/web/public/brand/dreniak-document.svg` retains that source; `apps/web/public/brand/dreniak-document.png` is its deterministic browser rasterisation for Word compatibility. The logo is loaded from the application's own origin and embedded in the DOCX. Missing or invalid branding fails the download with a retryable error. Headers and footers identify Dreniak Limited; no addresses, company registration numbers, contact details or signatures are invented.

## Verification boundary

Tests cover every catalogue template and reference resource, ZIP CRCs, XML parsing, relationships, branding, native structures, Unicode preservation, escaping, content limits, profile isolation, long-document summary separation, retries and CSV compatibility. Browser checks cover preview, editing, download and metadata creation without live authentication.

Generated template packages were also opened with python-docx. Microsoft Word successfully opened representative generated files and read their content. Its PDF exporter stalled even on a minimal control document created by python-docx, so Word pagination and per-page visual inspection remain unverified on this host. Local browser content-preview checks are separate from Word pagination, real-device behaviour and hosted file-delivery acceptance.

The production JavaScript cap is 280 KiB following explicit owner approval on 16 December 2026. The strict size, credential and development-code build checks remain enforced. The owner-requested exclusions for `docs/STATE.md` and `docs/CLIENT_DELIVERY_IMPLEMENTATION.md` remain unchanged.
