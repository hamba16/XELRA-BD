# Showcase implementation plan

Date: 2026-12-08 (Africa/Nairobi). Inputs: XELRA-SHOWCASE-PROMPT and Amendment 1 supplied by the owner. Amendment 1 supersedes conflicting original assumptions. This plan adopts their product requirements, subject to the repository's active decisions and immutable migration history. No deployment or provider changes are authorised by a local implementation.

## Reconnaissance

Read STATE, IMPLEMENTATION and decisions before the module registry, backend interface, role catalogue, document templates, finance/operations workspaces and tests. The existing narrow API, approval engine, document numbering, checklist engine and profile-scoped drafts are the extension points. Finance currently uses whole UGX; converting those persisted amounts would change history. Preserve them.

DreniakSite is reachable locally. Its engineering content lists Construction Engineering as the featured sector and Highway and Transportation Engineering, Architecture and Structural Engineering, Water Resources Engineering, Project Management, and Materials and Geotechnical Engineering as sectors. The Asset Management prism names Understand, Manage, Invest, Digitise, Protect, Grow. These are service stages; proposed operational gates still need Dreniak confirmation. Source provenance and conflicting requirements are in [DECISIONS.md](DECISIONS.md).

## Gap matrix at reconnaissance

R = existing register, P = partial workflow, D = draft resource, — = missing. These describe local implementation, not hosted acceptance. Each cell includes the batch responsible for extending it.

| Module | Register | Lifecycle | Templates | Reports | Integrations | Country | Tests / closing batch |
|---|---|---|---|---|---|---|---|
| Home / director | Snapshot | P / 11 | — / 1 | P / 11 | — / 10 | — / 2 | Synthetic browser / 11,13 |
| Requests | R | Existing approval engine / 4,8 | D / 1 | — / 11 | Outbox / 10 | — / 2 | PGlite, browser / 12 |
| Projects / Engineering | R | P / 5 | D / 1 | P / 11 | — / 10 | — / 2 | PGlite, browser / 5 |
| Documents | R | Review/release | D / 1 | — / 11 | Private files / 12 | — / 2 | PGlite, browser / 12 |
| Field reports | R | Offline capture/sync | — / 1 | — / 11 | Private files / 12 | — / 2 | Local queue, browser / 5,12 |
| Asset Management | R | P / 6,7 | D / 1 | P / 11 | — / 10 | — / 2 | PGlite, browser / 6,7 |
| Work Orders | Checklists | P / 5 | P / 1 | — / 11 | — / 10 | — / 2 | Checklist tests / 5 |
| Maintenance | Assets/checklists | P / 6 | P / 1 | — / 11 | — / 10 | — / 2 | Checklist tests / 6 |
| Procurement / suppliers | R | Requisitions only / 4 | D / 1 | — / 11 | — / 10 | — / 2 | PGlite, browser / 4 |
| Inventory | Equipment/custody | P / 6 | D / 1 | — / 11 | — / 10 | — / 2 | PGlite, browser / 6 |
| Real estate | Portfolio | P / 7 | D / 1 | — / 11 | — / 10 | — / 2 | PGlite, browser / 7 |
| Finance | R / UGX | Claims, shadow payroll / 3 | D / 1 | P / 11 | Local CSV matching / 3,10 | — / 2,3 | PGlite, browser / 3 |
| People | Registers | Leave/checklists/attendance / 8 | D / 1 | P / 11 | Careers missing / 10 | — / 2,8 | PGlite, browser / 8 |
| Clients / BD / tenders | Project membership | P / 9 | D / 1 | — / 11 | — / 10 | — / 2 | Isolation tests / 9,12 |
| Quality / risk / policies | Generic records | P / 8 | D / 1 | — / 11 | Outbox / 10 | — / 2 | Approval tests / 8 |
| Helpdesk | R | Tickets/threads | — / 1 | — / 11 | Delivery unaccepted / 10 | — / 2 | PGlite, browser / 10 |
| Administration | Health/audit | P / 10,12 | — / 1 | P / 11 | Disabled / 10 | — / 2 | Operations tests / 12 |
| Settings / sample roles | Reference only | Isolated practice / 13 | D / 1,13 | — | None by design | — / 2 | Isolation, browser / 13 |

## Ordered batches and definition of done

1. Reference foundation: versioned checklists, policy skeletons, catalogues, report definitions, division document outlines, contextual empty states and exact minor-unit money utilities. Reuse document drafting and checklist creation; never auto-seed business rows. Keep drafts scoped by profile. Publish a local checkpoint.
2. Country/entity: one Dreniak Limited entity; all three operating regions active; optional registration details empty; nullable record scope, Region/clock controls, Countries and Primitives settings, generic setup completeness and timezone handling. Toggle changes audited and never delete data. Preserve permissions independently of filtering.
3. Finance: immutable FX snapshots, switchable reporting preference, as-of FX selection, empty tax profiles, versioned/effective-dated editable ladders with Director confirmation, milestone/retention terms, petty cash, Xero export, reconciliation. No live threshold amounts seeded. Migrations and allow/deny tests precede enabled UI.
4. Procurement: explicit transitions, two-quote evidence, PO/receipt/bill matching, payment SoD and exceptions.
5. Work orders/variations: assignment, offline evidence, time/materials, costs and certification.
6. Maintenance/inventory: recurrence, condition history, stock movements/valuation and custody.
7. Real estate: lease terms, rent schedules, invoices/receipts, arrears and inspections.
8. People/quality/policies: recruitment, appraisals, reminders, conflict checks, audits and controlled publishing.
9. Clients/BD: pipeline, tenders, project hand-off, client isolation, surveys and signature evidence.
10. Integrations/jobs: disabled country bank/mobile/Open Banking connectors, CSV/OFX/MT940/CAMT.053, idempotency/leases/retries, audited walkthrough archive jobs, narrow APIs and setup reminders.
11. Reports/home screens: permission-scoped server aggregation, active currency/rate-date disclosure, primitive-aware output, audit-aware exports, saved views and transparent estimates.
12. Operations/acceptance: local genuine-JWT matrix, file/backup drills, performance budgets, health and executable acceptance pack.
13. Walkthrough/polish: isolated examples per role, audited show/hide/archive/restore/auto-archive settings, no archived discovery surfaces, coherent live screens with examples archived, full viewport/accessibility sweep.

For each batch: smallest regression check, typecheck, unit/database tests, build/marker budget, browser, infrastructure, native database checks, local Supabase lint, credential scan, palette and Omega. Record unavailable environments as unavailable, never as passing. Inspect the final diff, update checkpoint/status, and commit only the batch's source. No push, migration application or external publication. Stop at a clean batch boundary if the implementation budget is exhausted; later lifecycle UI remains planned or retains its truthful partial boundary.
