# Glass redesign, document portal and division modules batch

Date: 2 December 2026. Branch: `redesign/glass-portal`, based on `origin/main` at `00b66a7`.
Scope: the client review of 1 December (colour too pale, wanted an iPhone glass feel, the system felt caved in, no document portal, no clear difference between Engineering and Asset Management). Blueprint sections 2 and 9 (brand/UI), 6.2 (documents) and the Master Plan items "company document center, client document center, policy library" and "Asset Management module inside the Central Director profile".

## What changed

1. **Look.** `design/xelra-glass.css` is loaded last and owns colour, glass and shell layout. It fixes two bugs in the previous layer stack: the rail lost `position: fixed` (leaving a 250 px gap), and the rail text was pale blue on cream. The canvas is now a soft Dreniak red/indigo light field. Engineering adds ruled lines, and Asset Management adds arcs. Surfaces use translucent fill, background blur, a bright top edge and a soft shadow. Status uses green/amber/red with text. The solid tier still applies for reduced transparency, high contrast and forced colours.
2. **Less congestion.** The home screen is a short greeting, four headline numbers, then two columns: decisions and requests on the left; quick actions, notifications and the operational overview on the right. The sidebar is grouped into Work, Divisions, Company and Support. Section page headings no longer sit in a box.
3. **Document portal.** It has libraries for all documents, the policy library, Company, Engineering and Asset Management, plus one folder per project for project and client files. It also has search, a status filter, a grid or list view, and a New document button. Documents is in every principal's navigation; the database decides what each person sees.
4. **Migration `20261202090000_document_portal.sql`** (forward-only):
   - adds `api.document_library` (type/project/library filters) and `api.document_facets` (sidebar counts), both security invoker under `docs.files` RLS;
   - adds the policy library: every active **staff** principal may read **released POL** documents. It changes nothing else. Clients, contractors, auditors, drafts and other types keep their existing scope. `work.document_detail` is wrapped, not edited.
5. **Asset Management module.** It is built on the existing `portfolio` register, so `registers.manage` (Central Director by default) still governs it. It has a portfolio KPI band, a condition bar with filters, asset cards, a survey schedule, Add asset, and a Log condition survey action that appends to the asset's survey history (bounded to the 30 newest entries of 300 characters each, inside the 16 KB record cap).
6. **Engineering home.** It is a delivery board with progress and spend per project, a drawing and report pipeline, and site work. It reads only the snapshot that is already scoped.

7. **Header removed on desktop (follow-up, same day).** The greeting is now the first thing on screen. The division view moved into the side menu as a "Divisions" section (My view, Engineering, Asset Management). Choosing one sets the whole-app view and opens that division's home, and a "Viewing" tag marks the active view. Search sits at the top of the side menu (Ctrl K still works). Sync status and the light/dark toggle sit beside the profile. Phones keep a compact top bar because they have no side menu. The Central Director starts in "My view" (the combined view), which matches the Master Plan ("combined view"; "Asset Management … reached from inside the Central Director profile"). Blueprint 9.3 placed the division control in the header; this is a deliberate change to that design detail.
8. **Dark button fix.** An older hover rule whitened every hovered button, hiding the label on dark buttons. It has been removed, and dark buttons now keep their label in every state (measured at 5.3:1 or better in light and dark themes).

## Acceptance

- `tests/document-portal.test.mjs` (PGlite, real migrations) covers type, project and division filters; facets that count only readable rows; the client gate (released + published + paid); the policy library for staff only (not clients, auditors or contractors, nor suspended staff); and invalid filters and the anon grant.
- `tests/browser/modules.spec.ts` covers the Asset Management condition filter and survey log, the separate Engineering board, the staff policy library, narrow-viewport fit and axe checks.
- Existing browser tests that pinned the previous visual details (heading text, drafting grid, search-pill blur, primary button radius) were updated to the new design. Document tests now open New document and List view first.
- Results: 56/56 Node+PGlite, 6/6 Python, lab suite, 28/28 Chromium, build at 131.7 KB gzip of a 256 KB budget, infrastructure checks.

## Open decisions for the client

- Should Asset Management staff (not only the Central Director) get `registers.manage` on AMG for the portfolio? That needs a role-permission migration and the Director's consent record.
- Should staff read **released** documents of their own division beyond policies? It is currently only policies.
- The condition scale is Good, Fair, Poor, Critical. Confirm it, or supply Dreniak's own scale.

Status: local only. Nothing was deployed, migrated to a hosted project or pushed.
