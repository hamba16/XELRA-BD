# Next Agent Implementation Prompt

Implement the first two build horizons for XELRA using the evidence in `docs/client-feedback-review/REPORT.md` and `functionality-matrix.csv`.

Read `AGENTS.md`, `docs/IMPLEMENTATION.md`, `docs/CURRENT_STATE.md`, `XELRA_BLUEPRINT.md`, `apps/web/src/main.tsx`, `apps/web/src/style.css`, `apps/web/src/workspace-theme.css`, `apps/web/src/DocumentWorkspace.tsx`, `apps/web/src/data.ts`, `packages/lab/src/ui/tokens.css` and the relevant migration tests before editing.

Preserve the existing worktree and unrelated changes. This task modifies source only inside normal source and test files. Reports in `docs/client-feedback-review/` are evidence deliverables and must not be rewritten unless implementation evidence changes.

Do not edit existing migrations. Add forward-only migrations only if implementation requires schema changes. Do not add credentials or secrets. Do not deploy, apply hosted migrations, change DNS or push.

## Batch 1: glass visual system

Adopt `docs/client-feedback-review/design-token-proposal.css` after integrating it with the existing tokens.

Required changes:

1. Add elevation tokens for compact, standard and modal surfaces.
2. Apply glass consistently to the dashboard hero, summary cards, quick actions, command palette, request detail and document panels.
3. Preserve the existing red Engineering and indigo Asset Management identities.
4. Add a stronger but controlled light and dark background.
5. Maintain square or only moderately rounded containers where the existing blueprint language requires it.
6. Provide non-glass fallbacks for unsupported browsers, reduced transparency and forced contrast.
7. Preserve 44 pixel controls, keyboard focus, status words and icons.
8. Do not blur the entire app root or large scrolling areas.

Acceptance:

- The dashboard, documents and finance pages pass desktop 1440 by 900 and mobile 390 by 844.
- Light and dark themes retain readable text.
- Axe has zero serious or critical findings.
- Playwright mobile and desktop suites pass.
- Backdrop filtering is disabled in reduced transparency and unsupported environments.

## Batch 2: division landing dashboards

Add separate Engineering and Asset Management landing states without removing shared services.

Required Engineering dashboard:

- Project delivery summary.
- Active projects.
- Drawings or BOQ placeholders with real empty states.
- RFIs and certificates.
- Current approvals.
- Recent project activity.

Required Asset Management dashboard:

- Asset register summary.
- Asset by location or condition.
- Maintenance due.
- Open work orders.
- Inspection activity.
- Current approvals.

Requirements:

- Reuse `ENG`, `AMG`, `COR`, lens, permissions and existing data types.
- Add `Engineering` and `Asset Management` routes only from confirmed division scope.
- Shared navigation remains for inbox, documents, people, finance and helpdesk.
- Do not implement synthetic live auth mixing or browser-only permission enforcement.
- All real filtering must remain in Supabase views, RPC or RLS.

Acceptance:

- Switching lens in a combined profile changes the landing content and division vocabulary.
- A profile assigned only to one division does not see the other landing.
- Synthetic profile switcher remains development-only.
- The existing browser suite passes.
- No real identities or live records are added to seed or tests.

## Batch 3: project depth

Build a project workspace from the existing project read model.

Required:

- Project summary, milestones, tasks, risks, documents and activity.
- Project filters and detail drill down.
- Budget and actual display.
- Status and health labels.
- Comments or activity feed.
- Explicit loading, empty and error states.

Acceptance:

- Project navigation opens a meaningful detail route.
- No fake production metrics are displayed.
- Live data or explicit empty states are used.
- RLS scope is preserved.
- Existing project PGlite and browser tests pass.

## Batch 4: document portal

Turn the existing document table into a portal shell.

Required:

- Dedicated top-level navigation and stable page heading.
- Division and project scoped library roots.
- Folder or collection metadata with breadcrumbs.
- Grid and list views with persisted view preference.
- Drag and drop upload.
- Upload queue with progress, retry and reservation retention.
- PDF, image and Office preview with a safe download fallback.
- Metadata, tags and owner.
- Full-text and metadata search.
- Version history and supersession display.
- Per-document permission behavior.
- Comments and audit timeline.
- Approval link when a formal document approval exists.

Keep the existing lifecycle RPC and private Worker. Do not expose R2 URLs or object keys to the browser. Keep all private operations behind the caller JWT and server RLS.

Acceptance:

- A document can be found, previewed or safely downloaded according to permission.
- Upload reservation survives remount and retry and confirms only after Worker verification.
- No public bucket URLs appear in source or network responses.
- Folder navigation and filters remain keyboard accessible.
- A file with wrong MIME, size or signature is rejected.
- Playwright document tests pass.
- PGlite document lifecycle tests pass.
- Hosted Worker file delivery remains UNVERIFIED until credentials and real hosted test acceptance exist.

## Batch 5: verification

Run the smallest relevant test after each batch.

Minimum:

1. `npm run typecheck`
2. `npm test`
3. `npm run build`
4. `npm run test:browser`
5. `npm run infra:check`

For schema changes, run actual PGlite migration tests and local Supabase lint if Docker is available. Do not run reset or destructive commands against hosted Supabase.

Update `docs/CURRENT_STATE.md` and `docs/IMPLEMENTATION.md` only to record verified implementation boundaries. Do not convert local success into production certification.
