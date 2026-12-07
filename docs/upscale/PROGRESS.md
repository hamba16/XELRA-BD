# XELRA Upscale V3 progress

## Current record — 2026-12-05

Production source: remote `main` at `6f16b8c`. Active branch: `upscale/v3` at `8a75859`, also present remotely, diverged from main by 3 commits ahead / 4 behind. `redesign/clear-structure` and `ui-upscale` still need review before branch retirement. The old remote Preview branch is absent.

The current user decision is Vercel-only for the frontend, with Cloudflare Worker/R2 retained for backend file functionality; custom-domain and DNS work are paused. Synthetic sample profiles are local Vite development only. These source changes are uncommitted and have not been deployed.

5 Dec verification: `npm test` (59 Node, 6 Python, 61 lab DB plus ancillary checks), app/lab typecheck, production build, infrastructure checks, Vercel deployment-boundary tests, and Worker file tests passed. The build measured 248,170 gzip JS bytes against the 256,000-byte limit and emitted a large-chunk advisory. Browser tests passed 45/46; Omega remains at 8,627 across 264 renderings, failing its zero threshold. This is a heuristic rule-hit sum, not a WCAG score or count of unique defects.

The live Vercel deployment still follows `main`; V3 is not merged. The main branch's latest CI run failed the CSS-entry test that passes locally on V3. Hosted Supabase has not applied the document-portal migration and reports `api.documents` without `security_invoker=true`; local remediation and RLS tests pass, but hosted migration history is unchanged because the CLI is not linked. Hosted Auth0/Supabase/R2 acceptance, backup/restore, Worker Cron and domain setup remain open.

## V3 work packages

- [x] WP0. Refresh branch truth, capture clean-main checks, classify Omega, confirm production lineage, and correct the state/gate ledger.
- [x] WP1. Establish one shared token authority, cascade layers, theme states and a simplified shell style entry.
- [ ] WP2. Define shared panel, metric, status, progress, chart, list, empty, skeleton, error, filter, detail-sheet and page-header contracts.
- [ ] WP3. Complete dashboard-to-project inspection across populated, empty, loading, error, restricted, keyboard and mobile states.
- [ ] WP4. Deliver the data-backed dashboard, filters, scope labels and honest onboarding states without changing authority boundaries.
- [ ] WP5. Apply shared patterns across Overview, Collection, Detail, Workflow and Reader page families.
- [ ] WP6. Polish section art, glass restraint, short motion, reduced-motion parity and responsive keyboard behavior.
- [ ] WP7. Run all gates, add branch-purpose/parity checks, compare local and production builds without hosted Preview deployments, and provide evidence. No push to `main` until gates are green.

## Historical Instrument Grade work (superseded; not current V3 evidence)

The following legacy steps and measurements are retained for provenance only. Their source commit, code state, palette rules and Omega results differ from the refreshed `eb61c94` baseline. Do not treat them as current acceptance or design authority.

## Steps

- [ ] U0.1 Confirm base and five guard tests, record missing pieces.
- [ ] U0.2 Audit and resolve D1 through D7 in steps of at most five files.
- [ ] U0.3 Capture 1440x900 and 390x844 baselines for three profiles and two themes.
- [x] U1.1 Install the unchanged supplied probe and certification runners.
- [x] U1.2 Record baseline Omega by route, orbit row and counter.
- [ ] U1.3 Resolve violations without increasing Omega.
- [ ] U2.1 Create Home, Collection, Workspace, Flow and Reader layouts.
- [ ] U2.2 Map every route and remove superseded layout CSS.
- [ ] U3.1 Add section art and concentric geometry.
- [ ] U3.2 Add dark elevations and typography finish.
- [ ] U4.1 Living lens mark and synchronised art.
- [ ] U4.2 Grouped keyboard command palette and route transitions.
- [ ] U5.1 Editorial figures and edge-aware tables.
- [ ] U5.2 Monoline graphics and loading/decision choreography.
- [ ] U6.1 Private reading room with safe file fallbacks.
- [ ] U6.2 Shared actionable empty states.
- [ ] U7.1 Full orbit, layout invariance, palette, axe and required checks.
- [ ] U7.2 Static deltas and dynamic videos.
- [ ] U7.3 Certificate, delta ledger, walkthrough and client reply.

## Measurements

Baseline full Omega: 1283 across 264 permitted renderings. Diagnostic progression: 411, 95, 12, 0 across the same 70 renderings. The full final orbit is still required. The probe was copied unchanged from the supplied prompt.
After every implementation step: typecheck and the same Omega probe. If the measured total rises, revert that step and reduce its scope. Each batch ends with the required full checks. Generated evidence files are not source changes.

## Step log

| Step | Files | Commands | Result | Omega |
| --- | --- | --- | --- | --- |
| Orientation | none | git fetch XELRA --prune; git diff 00b66a7..XELRA/main | Remote unchanged | Not measured |
| U1 kit | probe, spec, package/lock, delta/record runners | typecheck; diagnostic Omega | Pass; pixelmatch 5 and pngjs are development-only | 411 |
| U0 shared correction | tokens, glass, matte, workspace theme, main | typecheck; diagnostic Omega | Pass; section inheritance, real spine, nested-glass removal, geometry and touch targets | 95 |
| U1 residual A | workspace theme, main, DocumentWorkspace | typecheck; diagnostic Omega | Pass; quieter type scale, one primary on division homes, document actions disclosure | 12 |
| U1 residual B | workspace theme | typecheck; diagnostic Omega | Pass; native closed disclosure layout explicitly hidden; redundant empty icon removed | 0 |
