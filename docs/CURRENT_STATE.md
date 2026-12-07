# Verified build state — 29 November 2026

**Update — 7 December 2026:** A forward-only View as impersonation migration and PGlite coverage were added locally. The feature is disabled, the IT wall is unchanged, and hosted acceptance is not done.

## Update — 5 December 2026

The active user decision is Vercel-only for the frontend, with Cloudflare Worker/R2 retained for backend functionality. Hosted Preview deployments and the alternate static-host release workflow are retired; custom-domain and DNS work is paused. Development samples now load only in local Vite development, and the production bundle rejects their markers in every build. This decision supersedes the older hosting recommendation below without changing the remaining blueprint requirements.

Local verification on `upscale/v3` (`8a75859`): 59 Node, 6 Python, 61 lab database and ancillary tests passed; app/lab typecheck, production build and `infra:check` passed. The build measured 248,170 gzip JavaScript bytes against the 256,000-byte limit, with development markers absent and a large-chunk advisory. The browser suite passed 45/46; Omega failed at 8,627 across 264 renderings. These are local results only; the source changes are uncommitted and undeployed.

The live `main` deployment remains on Vercel. Branch consolidation is open: `upscale/v3` is 3 commits ahead and 4 behind `main`, and two older UI branches remain. The latest main CI failure is the CSS-entry check that passes on V3. Hosted Supabase has 17 migrations applied; the repository's `20261202090000_document_portal` migration is not present remotely, so the live document-library RPCs are absent. Hosted `api.documents` also lacks its `security_invoker` option despite a forced-RLS policy on `docs.files`. A forward-only fix and allowed/denied PGlite regression are prepared locally, but not hosted: the Supabase CLI is not linked and local Supabase/Postgres lint is unavailable because Docker/`TEST_DATABASE_URL` is absent. The Cloudflare Worker has no production Cron triggers; backup restore and object recovery are unaccepted. The Vercel custom domain is deliberately deferred.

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
| Sign-in | Supabase Auth email-link UI, tab sessions, idle lock, local token revocation and private profile images | Hosted email delivery, step-up and live provisioning/device acceptance |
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
