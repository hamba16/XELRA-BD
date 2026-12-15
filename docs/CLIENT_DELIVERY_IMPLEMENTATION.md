# Client delivery implementation

Authorised 15 December 2026. Directors are scoped to Engineering and Asset Management, with country filters over existing authority.

## Delivery order

1. Explicit document audience, revision comments, contextual reader, download names and upload recovery.
2. Client project dashboard and division-scoped director client portfolio, ownership and handovers, published updates and client financial records.
3. Structured client requests, delivery work, asset maintenance history and recurring follow-up.
4. Action centre, authorised search and notifications with direct destinations.
5. Regression, browser, build and infrastructure verification; documentation of remaining hosted acceptance.

All changes and forward migrations remain local. No provider deployment, hosted migration, DNS change or outbound notification delivery is authorised by this implementation task.

## Design decisions

- Document release and external sharing are separate actions. Existing and newly revised documents start internal. External access still requires active membership, an eligible published project and the existing recorded-payment condition for clients.
- A preview uses the authenticated private file service. Office and CAD files retain an explicit download fallback; no third-party conversion receives private files.
- Keep the verified 20 MB upload limit until representative large drawing files and a resumable upload design are accepted. Display the limit before selection and preserve local retry files.
- Client views omit internal budgets, recorded costs, staff-only notes and internal audit details. Financial information requires explicit publication; recorded payments must never imply bank reconciliation.
- Metrics link to source records and state their scope. Country is a filter, not an access grant. No inferred client health score or AI-generated business claims.
- Reuse the shared shell, document lifecycle, approval engine and existing register components. Synthetic examples remain development-only.

## Acceptance record

The implementation includes:

| Priority | Delivered local behaviour | Where to use it |
|---|---|---|
| 1 | Explicit revision sharing/revocation, comments with audience and optional page, PDF/image/field-photo previews, original download names, cancellable uploads with retained retry files | Documents, project files, field reports and approval evidence |
| 2 | Paginated client project dashboard, focused client tabs, division-scoped client portfolio, project ownership and published/internal updates | Projects; directors select Client portfolio |
| 2 | Publication of invoices tied to released shared invoice documents; bounded, idempotent recorded receipts; client-safe invoice balances | Finance and the project's Invoices view |
| 3 | Private client requests, assigned delivery work, due dates, evidence, review and completion; asset history and recurring maintenance follow-up | Project work, Work Orders, Maintenance and individual asset records |
| 4 | Action centre, permission-checked record search and in-app notifications with direct destinations | Home, command search and Notifications |

New migrations are `20261215084249_document_audience_and_review.sql`, `20261215084806_client_delivery_workspace.sql`, `20261215085758_delivery_actions_and_maintenance.sql`, `20261215090216_workspace_search_and_activity.sql` and `20261215091221_contextual_document_evidence.sql`. Existing migration history was not edited.

Client reassignment is allowed only for empty projects; it removes previous client memberships/sharing and clears publication/payment eligibility. Projects with client or delivery history require a separate project, preventing old conversations, milestones or invoices from following a new client.

The local suite passed 120 Node tests, six Python tests and the lab suite (including 61 database assertions). Actual migrations and `supabase/tests` also passed in disposable PostgreSQL 18.3. This is separate from the required Supabase/PostgreSQL 17 acceptance environment. `supabase db lint --local --level warning --fail-on warning` was attempted but could not connect to a local Supabase database.

Final local verification:

- Typecheck, production build, infrastructure checks, palette checks and module-document synchronisation passed.
- The full browser run passed 108 of 110 scenarios. One scenario was interrupted by a development reload; one used the previous disclosure selector. Both passed in the final six-test rerun, which also reran all four new client/delivery journeys. No known failing scenario remains.
- The Omega visual gate reported zero findings across 264 renderings. Client desktop/mobile screenshots are in `.validation/client-dashboard-final-*.png`.
- Production JavaScript is 274,155 gzip bytes within the unchanged 276,480-byte budget. The compiled sign-in screen rendered without runtime exceptions and excluded the development selector.
- Credential scan findings requiring review, real unpublished findings and real published findings are all zero. Existing migration files and dependency lockfiles were not changed.
- Latest logs: `.validation/client-delivery-tests-final.log`, `.validation/client-delivery-browser-final.log`, `.validation/client-delivery-browser-rerun.log`, `.validation/client-delivery-build-final.log` and `.validation/client-delivery-secret-final.log`.

Hosted RLS/Data API, R2 delivery, real-account and physical-device acceptance remain separate from these local checks. The local Supabase lint connection failure remains an explicit acceptance gap.

## Deliberately retained boundaries

- Office/CAD files download in their original format; no external converter is provisioned. PDF and supported images preview privately. The 20 MB limit remains until a resumable large-file design is accepted with representative files.
- AI summaries, guessed client health scores, bank settlement claims, costing/dispatch, spare-parts inventory and legal contract certification are not introduced by this work.
- New notifications are in-app. Existing outbound delivery, quiet time and leases remain unchanged; no new scheduler or email delivery was activated.
- Apply and verify the forward migrations in the intended environment before deploying the matching frontend and Worker changes. No hosted migration or publication was performed in this task.
