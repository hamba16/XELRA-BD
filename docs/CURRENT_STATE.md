# Verified build state — 29 November 2026

**Provider update:** [30 November Phase Zero bootstrap](batches/phase-zero-provider-bootstrap.md) records actual remote state/GitHub changes and the unapplied application plan. Hosted phase acceptance remains open.

This assessment supersedes the 26 November inventory for current implementation scope. It compares the complete source blueprint, its integrated amendments, implementation/UI records, infrastructure context/runbook/validation, current application/Worker/migration sources and executable checks. The earlier inventory materially understated the code added on 27 November.

Later on 29 November, the [Phase Zero autonomy and access assessment](batches/phase-zero-autonomy.md) verified actual provider resources, repaired the profile-image CI test, added browser CI coverage and a forward lint migration, and passed the policy suite and strict lint on local Supabase PostgreSQL 17. Hosted acceptance remains open; the record below describes the earlier file-delivery batch.

## What was already present when this batch started

| Area | Existing executable scope | Remaining boundary |
| --- | --- | --- |
| Foundation | Static Vite/React SPA, narrow API, RLS, audit chain, migration/release gates, operations/backup scripts | Phase 0 hosted DNS/TLS, real restore, schedulers and tenant acceptance remain unproven |
| Approval engine | Transactional submit/decide/withdraw; current permission and delegation checks; four-eyes; timeline and saved history | Bulk-safe decisions/undo and complete business-specific purchasing rules |
| Documents | Approval-backed release, return for changes, revision lineage, typed-name acknowledgement and local sample files | Private upload transport was absent; completed in this batch. Legacy ingestion and SharePoint remain |
| Helpdesk | Ticket lifecycle, reporter/support-only discussion, stale-write checks, configured working calendars and SLA calculation | Screenshot storage/deletion, provider provisioning and full technical administration |
| Projects | Editable project lifecycle, budget/progress health, milestones, expiring memberships and project discussion | Complete project/task management and externally accepted client portal |
| People | Contracts, authorised leave adjustments/history, attendance capture, timesheets and status changes | Complete employee administration, automatic leave accounting, statutory rules and production HR acceptance |
| Registers/checklists | Scoped registers, asset custody, templates, immutable run snapshots and completion evidence | Each thin register still needs its full business-specific module kit |
| Finance | Expense/requisition drafts and approval routing; financial line validation; balanced internal journals; neutral CSV; browser CSV reconciliation with reviewed grouped matches | Bills/invoices/POs remain draft workflows; accounting integration, bank ledger posting and cash/forecast inputs remain |
| Payroll | Verified PAYE dependency, shadow periods/inputs, scoped review, period lock, employee-only shadow outputs | Approved statutory tables/deductions, real shadow comparison, payslip PDFs and bank-specific payment outputs |
| External/audit | Payment/publication project gate, contractor membership, named auditor findings and expiry, local audit exports/verification | Full external homes, grievance exclusions, external weekly anchors and verified archival/pruning |
| Sign-in | Invited OAuth/OTP UI, tab sessions, idle lock, local token revocation and private profile images | Tenant MFA/OTP delivery, step-up and live provisioning/device acceptance |
| Field | Profile-isolated IndexedDB queue, compressed camera input, conflict-safe report replay | Photos could not be sent live. Private transport and synced history are completed in this batch; physical/offline-auth acceptance remains |

These are implementation boundaries, not declarations that every module satisfies the blueprint's ten-artifact definition of done. Baseline typecheck and unit/database/lab tests passed. Baseline browser testing passed 13/15, exposing the two layout regressions addressed in this batch.

## Completed in this session

The selected scope was the common file-delivery dependency beneath documents, approvals, expense evidence and field reporting, plus document-list usability. It was chosen instead of rebuilding modules that the older inventory incorrectly called untouched.

See [private file delivery batch](batches/private-file-delivery.md) for the complete behaviour, trust boundaries, tests and rollout order. The implementation adds authenticated and verified document/field uploads, stale-write and replay protection, private downloads, a synced-report history, receipt-bound acknowledgements, and server-side document search/pagination with saved filters and draft persistence.

Final checks: 48 root Node tests, 6 Python tests, 61 lab database tests plus ancillary lab checks, and 18 Chromium tests pass. App/lab typechecking, production build, infrastructure checks, native PostgreSQL policies and forward-only migration validation pass. Supabase local lint remains unrun successfully because the local Supabase database is unavailable. The batch record distinguishes native PostgreSQL 18 evidence from the intended Supabase PostgreSQL 17 target.

No hosting, DNS, mailbox, account provisioning, hosted migration, release or production data change was performed. No commit or push was requested or performed. Original blueprint files and previous migration history were preserved.

## Next substantial build scopes

1. Close Phase 0/hosted acceptance using the runbook: tenant access, matching local Supabase lint, hosted role/file tests, DNS/TLS, dual schedulers, encrypted restore and object recovery. Local source completion does not move the phase exit gate.
2. Finish core operational evidence: external audit anchoring, verified archive storage/retention, notification tenant delivery, helpdesk screenshot destruction and tombstones.
3. Finish the money workflows on existing primitives: supplier bills/invoices/PO approval and settlement, statement persistence, controlled journal posting, opening balances and 13-week cash read models. Payroll remains shadow-only until verified inputs and Finance acceptance exist.
4. Complete people and external modules: leave accounting/calendar rules, complete employee/contract administration, grievance exclusion, auditor-seat administration and role-specific homes.
5. Finish physical-device, authentication, accessibility, load and recovery acceptance before launch.

AI context, payment providers, bank feeds, legal conclusions, tax rates, provider entitlements and real external identities remain unconfigured or unverified. This batch introduces none of them.
