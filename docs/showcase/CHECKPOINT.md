# Showcase checkpoint

## Amendment 1 reconciliation — 2026-12-08

Re-read the complete original brief, current state, plan, decisions and checkpoint; inspected log/status. No showcase batch was finished when the amendment arrived. Existing application work predates this brief and is preserved.

| Batch | Status at amendment | Change required |
|---|---|---|
| 1 | In progress; pure reference/money files only, baseline typecheck passed | Correct country/entity/ladder wording; retain completed content; add source partner/title references. |
| 2 | Untouched | One Dreniak Limited entity, UG/KE/GB all active; generic setup completeness and Countries and Primitives settings. |
| 3 | Untouched | Editable versioned/effective-dated ladders; Director confirmation; mutable reporting preference with immutable transaction snapshots and as-of FX. |
| 4 | Untouched | Procurement consumes accepted ladder versions; no seeded live thresholds. |
| 5 | Untouched | Work orders/variations preserve country and historical money context. |
| 6 | Untouched | Maintenance/inventory follow active-region primitives. |
| 7 | Untouched | Property payments use enabled country formats; historical values unchanged. |
| 8 | Untouched | Equal country tax/holiday structure, empty/unverified rates, toggles suppress use without deleting data. |
| 9 | Untouched | Client/staff/supplier detail formats respect primitives; case studies never become records. |
| 10 | Untouched | CAMT.053/Open Banking and country payment adapter scope; disabled connectors; audited archive job. |
| 11 | Untouched | Report date/rate/currency disclosed; nearest prior rate and primitive-aware output. |
| 12 | Untouched | Acceptance matrix includes ladder versions, primitives, archives and provider-negative cases. |
| 13 | Untouched | Audited show/hide/archive/restore and optional job date; archive removes all discovery surfaces. |

Amendment inputs and the user's current-state file remain untracked user files, excluded from implementation commits. Nothing was applied to a hosted database, provider or DreniakSite.

Started: 2026-12-08 (Africa/Nairobi).

## Batch 1 — locally validated

Reconnaissance, authored reference library, existing template/checklist integration, contextual empty states and exact money utilities are implemented. Browsing references never creates business records; working copies remain scoped to the profile. The original user documents remain untracked and excluded from implementation commits.

Validation passed: typecheck, application tests, production build/marker budget, full Chromium suite including responsive axe and Omega, infrastructure, strict palette, credential scan, actual SQL policy tests on disposable local Supabase PostgreSQL, and local schema lint. Measured results are recorded only in [STATE](../STATE.md). The native Windows SQL harness now creates the same auth.users stub as the existing disposable harness; the separate memory-limited native run is not counted as acceptance. Database tests still do not establish genuine Auth JWT or hosted acceptance.

Evidence: `.validation/showcase-batch1-*-final.log`, `.validation/showcase-batch1-secret-native.log`, `.validation/showcase-batch1-sql.log`, `.validation/showcase-batch1-lint.log`. Local Supabase is available. Browser execution used one worker after concurrent Windows processes exhausted memory; the complete sequential rerun passed.

Next: batch 2 country/entity settings, region-aware reads, clocks and personal time zone. Draft batch 2 files are separate from the batch 1 checkpoint and must be reviewed and validated before activation. No hosted systems, providers, existing migrations or DreniakSite were changed.
