# UI verification boundary
Date: 2026-12-09

The Crossing System replaces the stacked legacy stylesheets. Existing workflow behaviour is retained while navigation and reusable surfaces share a single architecture.

The development-login smoke check verifies profile switching without live authentication. The family matrix covers viewport reflow, serious/critical axe findings, keyboard command access and the mobile sheet. Exact command results and any unresolved findings belong in `docs/STATE.md`.

Role Explorer coverage visits every reference profile, exercises sample tasks and local document downloads, checks unchanged identity and absence of business-service requests, and verifies denied entry for external users. Template coverage includes editable downloads, metadata prefilling, independent profile/template/blank drafts, UTF-8 bounds and narrow-screen accessibility. The PDF policy regression uses full Chromium to open a local PDF under the production frame/object restrictions and verifies that a remote frame is blocked. Operations coverage checks scoped registers, preserved asset metadata, category-specific checklists, own-run visibility and purchasing draft isolation. These are synthetic browser checks, separate from hosted account and file-delivery acceptance.

Screenshots under docs/design/evidence are synthetic local evidence. They do not certify hosted permissions, private object storage, physical devices, WebKit or owner vocabulary acceptance.

Settings uses category navigation with one visible panel, a compact mobile selector and addressable category links. Hidden panels stay mounted to preserve drafts; role checks still determine which company categories exist. Regression coverage checks history, direct category entry, notification draft retention, theme preferences and narrow-screen accessibility. Project milestones appear as a list in the selected project's summary, assets use aligned register rows, and document templates use a searchable list. Document libraries and project folders use a sidebar list with a mobile selector. Shared section controls use an underline for selection; document list/grid preferences remain available.
