# XELRA Full Current State

## 1. Purpose

This document is a complete reconstruction specification for the repository as it exists on 2026-12-08. It is intended so that a different engineering agent or team can construct a materially equivalent repository, application, database, Worker, infrastructure definitions, tests, and documentation without needing to probe the existing workspace.

XELRA is Dreniak Limited's pre-production operations workspace. It is not currently a complete production-certified ERP. It is a static Vite/React single-page application with:

- Supabase/Postgres authorization and application data;
- Supabase Auth for individual user sign-in;
- a React 19 browser application;
- local-only synthetic development profiles;
- a Cloudflare Worker for private file delivery and operations jobs;
- private R2 support storage;
- Terraform definitions for Supabase, Cloudflare and GitHub;
- forward-only PostgreSQL migrations;
- PGlite and native PostgreSQL tests;
- Playwright browser and axe accessibility tests;
- Vercel as the sole frontend deployment target.

Do not present passing local tests or local synthetic browser flows as hosted production acceptance.

## 2. Absolute source-of-truth hierarchy

If documents disagree, apply this hierarchy:

1. Live executable code and immutable migrations in this repository.
2. The Dreniak owner and implementation decisions below.
3. `files/XELRA_Blueprint.md`, the complete supplied source blueprint.
4. `XELRA_BLUEPRINT.md`, the integrated workspace edition of the blueprint.
5. `docs/decisions/*.md`, because they record later active decisions that supersede dated blueprint recommendations.
6. `docs/IMPLEMENTATION.md` and `docs/STATE.md`, for implemented boundaries and verification evidence.
7. `docs/UI_REVIEW.md`, for UI verification boundaries.
8. `infrastructure/*.md`, for current infrastructure and operations procedures.
9. Historical lab material and archived source documents, for evidence only.

The supplied blueprint's historical research, provider assumptions, tax and legal interpretations are not new verification. Statutory rates, legal conclusions, provider entitlements and live provider behavior require separate owner acceptance.

Active decisions that supersede older blueprint text:

- Vercel is the sole frontend host.
- Cloudflare Pages and Netlify are not frontend targets.
- Supabase Auth is the only application authentication system.
- Synthetic development profiles are development-only and cannot authenticate or access Supabase.
- Live View as/impersonation is a short-lived read-only platform-support workflow with the feature switch disabled.
- Custom domains and DNS cutover are paused.
- Cloudflare operations schedules and mail delivery remain disabled until external acceptance.

## 3. Repository identity and baseline

- Repository: `hamba16/XELRA-BD`
- Git branch: `main`
- Package name: `xelra`
- Package version: `0.2.0`
- Private npm workspace.
- Worktree should be clean at reconstruction baseline.
- Node support: 22 through 24, package engine `>=22 <25`.
- React: 19
- TypeScript: 7
- Vite: 8
- Supabase JavaScript: 2.119.2
- Supabase CLI: 2.109.1
- PostgreSQL convention: 17
- Terraform: 1.14.0
- Playwright Chromium and axe-core are used for browser verification.

The repository is a static application. The `out/` directory is generated build output and must not be hand-edited or treated as source. Generated/runtime directories include `node_modules/`, `out/`, `test-results/`, `.validation/`, `.tools/`, `.terraform/`, Python `__pycache__/`, and local PostgreSQL data directories.

## 4. Reconstruct the repository layout

```text
.
|-- apps/web/
|   |-- index.html
|   |-- public/
|   `-- src/
|-- packages/lab/
|-- supabase/
|   |-- config.toml
|   |-- migrations/
|   `-- tests/
|-- workers/edge/
|-- infrastructure/
|   |-- CONTEXT.md
|   |-- RUNBOOK.md
|   |-- VALIDATION.md
|   |-- scripts/
|   |-- terraform/
|   `-- github/
|-- tests/
|   `-- browser/
|-- scripts/audit/
|-- docs/
|   |-- decisions/
|   |-- design/
|   `-- source/
|-- .github/workflows/
|-- files/
|-- package.json
|-- vercel.json
|-- XELRA_BLUEPRINT.md
|-- README.md
`-- docs/STATE.md
```

### 4.1 Root files

- `package.json`: npm workspaces and command entry points.
- `vercel.json`: static build, Vercel SPA rewrites, CSP, noindex policy, caching, and route set.
- `.env.example`: public browser configuration template. It must never contain provider service keys.
- `README.md`: setup and verification summary.
- `XELRA_BLUEPRINT.md`: integrated workspace edition of the complete authority.
- `files/XELRA_Blueprint.md`: original complete supplied source blueprint.
- `netlify.toml`: historical fallback configuration; not an active frontend deployment target.
- `XELRA Master Plan.docx`: source planning artifact.

Do not expose service secrets through `VITE_*` variables or source files.

## 5. Package and command model

Install:

```powershell
npm ci --ignore-scripts
```

Application commands:

```powershell
npm run dev
npm run typecheck
npm run build
npm test
npm run test:browser
npm run infra:headers
npm run infra:check
npm run design:omega
npm run design:delta
npm run check:palette:strict
npm run preview
```

Package scripts are:

- `dev`: Vite on `127.0.0.1:3000`, strict port.
- `build`: strict TypeScript check, Vite build into `out/`, then application build-check script.
- `preview`: Vite preview on `127.0.0.1:4173`.
- `typecheck`: root and lab TypeScript checks.
- `test:browser`: Playwright browser suite.
- `test`: Node test suite, Python tests, and lab package tests.
- `infra:headers`: static header manifest check against `out`.
- `infra:check`: Python infrastructure validation.

Lab commands:

```powershell
npm test -w packages/lab
npm run bench -w packages/lab
npm run sim -w packages/lab
npm run palette -w packages/lab
npm run sweep -w packages/lab
npm run render-lens -w packages/lab
npm run typecheck -w packages/lab
```

## 6. Product scope

XELRA is Dreniak's operations and controlled-document workspace. The intended principal divisions are Engineering (`ENG`) and Asset Management (`AMG`), with Corporate (`COR`) shared scope.

Core implemented concepts:

- permission-filtered home/workspace summaries;
- requests and approval lifecycle;
- project register, milestones and progress;
- controlled document lifecycle;
- private document and field-report file delivery;
- offline field-report capture;
- role reference workspaces;
- people and HR records;
- finance records and journal posting;
- payroll shadow workflow;
- project and asset checklists;
- requisitions and supplier register;
- asset register, equipment details and custody;
- real-estate/property portfolio records;
- helpdesk tickets and private threads;
- operations health and audit tools;
- account and appearance settings.

The document can use a module as "live", "partial", or "planned". Statuses are implementation truth, not owner approval.

## 7. Module registry and implementation status

The navigation truth lives in `apps/web/src/modules.ts`.

| Module | Path | Status | What exists | Remaining boundary |
|---|---|---|---|---|
| Home | `/inbox` | partial | Permission-filtered summaries and decisions | Full cross-module overview acceptance |
| Requests | `/requests` | live | Submission, scoped decisions, withdrawal and history | Hosted owner acceptance |
| Projects | `/projects` | partial | Project register, milestones and progress | Complete engineering delivery lifecycle |
| Documents | `/documents` | partial | Controlled hub, revisions, private reader and editable templates | Hosted R2 acceptance |
| Field reports | `/capture` | partial | Profile-scoped offline capture and sync | Physical-device acceptance |
| Engineering | `/engineering` | partial | Division projects, documents and requests | Complete work-order lifecycle |
| Asset Management | `/assets` | partial | Registers, custody and condition records | Complete maintenance/property modules |
| People | `/people` | partial | People, leave, attendance and checklists | Complete HR acceptance |
| Finance | `/finance` | partial | Role-scoped finance, claims and payroll | Statutory/payment/hosted owner acceptance |
| Work Orders | `/work-orders` | partial | Project checklist templates, assignments, due dates and completion | Dedicated costing, dispatch and contract certification |
| Maintenance | `/maintenance` | partial | Asset inspection and maintenance checklists | Recurring schedules, spare parts and cost ledger |
| Procurement | `/procurement` | partial | Requisition approval, purchasing drafts and supplier register | Purchase-order release, goods receipt and payment |
| Inventory | `/inventory` | partial | Equipment details, condition, location, custody and history | Stock movements and valuation |
| Real estate | `/real-estate` | partial | Property/land portfolio and recorded values | Leases, rent collection and valuation acceptance |
| Helpdesk | `/help` | partial | Tickets and private threads | External delivery acceptance |
| Administration | `/admin` | partial | Operations health and audit tools | Backup and alert acceptance |
| Settings | `/settings` | live | Account and browser appearance preferences | Hosted profile-media acceptance |
| Sample roles | `/profiles` | live | Seeded and composed reference profiles, isolated sample tasks/documents | Real provisioning and role-owner acceptance |

Navigation module visibility is permission/division/principal aware. A module has a required principal list and/or division and/or permission. The visible set is filtered in `visibleModules(profile)`.

## 8. Frontend architecture

### 8.1 Application entry

`apps/web/src/main.tsx` contains:

- the authentication provider and session state;
- backend selection;
- live or synthetic profile selection;
- route/page state;
- division lens state;
- navigation;
- command palette;
- theme state;
- offline queue state;
- field capture state;
- live View as state;
- profile image state;
- notifications;
- mobile navigation;
- browser preferences;
- page composition.

The application initializes to the route segment in `location.pathname`. Known routes are rewritten in `vercel.json` to `index.html`. Unknown routes retain the genuine 404 behavior.

At `/`, the app may route by principal:

- `it_admin` -> `/admin`;
- `client`, `contractor`, or `auditor` -> `/projects`;
- all others -> `/inbox`.

### 8.2 Authentication

The implementation is in `auth.tsx` and `auth-session.ts`.

Authentication behavior:

- Supabase Auth is the only live authentication system.
- Password sign-in uses Supabase's email/password flow.
- Password recovery uses a Supabase recovery email and returns to `/` for an update-password flow.
- Public signup is disabled.
- OAuth and social providers are disabled.
- TOTP is not a current application sign-in requirement, although config retains related reference settings.
- Account records must be mapped explicitly to XELRA people.
- Unmapped auth users receive no active XELRA profile.
- Supabase JWT issuer and `session_id` checks are enforced by database identity logic.
- Individual attributable accounts are required; shared logins are prohibited operationally.

The provider persists session state in `sessionStorage`, refreshes tokens, detects auth callbacks, and binds a live token/logout pair. All live backend calls use the current session.

### 8.3 Development synthetic mode

Synthetic mode is controlled only by:

- `import.meta.env.DEV`;
- `VITE_DEV_LOGIN=true`;
- optionally `VITE_DEV_PROFILES`.

`apps/web/src/dev/profiles.ts` loads synthetic profiles.

Synthetic profiles:

- are anonymous local fixtures;
- do not call Supabase;
- do not sign into Supabase;
- do not use real identities;
- do not contain provider secrets;
- use local data and browser storage;
- must not appear in production bundles.

The profile switcher is built out of production code by the production marker checks. No synthetic profile should be imported into any live production auth path.

### 8.4 Data boundary

`apps/web/src/data.ts` is the browser backend interface.

It defines:

- `Profile`;
- `RequestRow`;
- `RequestPage`;
- `RequestDetail`;
- `ApprovalAttention`;
- `Project`;
- `DocumentRow`;
- `RecordRow`;
- `Snapshot`;
- `Backend`.

The live backend:

- creates a Supabase client using the public Supabase URL and publishable key;
- selects the narrow `api` database schema;
- stores auth session in `sessionStorage`;
- calls `profile`, `inbox`, view-backed table reads, and RPCs;
- reads projects, documents, people and records through scoped `api` views.
- keeps private file operations behind RPC/file-worker authorization.

The backend must not expose a service key in browser variables.

### 8.5 Live View as

The live feature is implemented in the database and UI but disabled by the feature switch.

Requirements:

- only `platform_support` may start it;
- it requires a Supabase `session_id` claim;
- the session binds real person, target person and auth session;
- maximum duration is 30 minutes;
- target eligibility excludes protected roles and sensitive permissions;
- it is read-only;
- table mutation triggers and mutation RPC behavior fail closed;
- audit records the real actor and target details;
- signing out or starting a fresh sign-in ends it;
- expiry or `end_impersonation()` ends it;
- a second auth session cannot inherit it.

The IT Admin reference catalogue remains separate from live View as and does not alter real identity or permissions.

### 8.6 Division lens

The Division Lens is a central design concept:

- `ENG`: Engineering, red.
- `AMG`: Asset Management, indigo.
- `COR`: Corporate or combined content.

Combined lens shows both visible divisions. Engineering-only users see Engineering. Asset-only users see Asset Management. Division visibility cannot override database permissions.

The design rule is:

- division colour identifies identity/context;
- action buttons use ink/neutral action styling;
- status communicates through icon, text and accessible state as well as colour.

## 9. Frontend source map

### 9.1 Core files

- `main.tsx`: application shell and orchestration.
- `data.ts`: live backend, types and profile/image operations.
- `auth.tsx`: Supabase authentication provider.
- `auth-session.ts`: token/logout binding and profile-scoped token verification.
- `modules.ts`: module registry and visibility.
- `RequestWorkspace.tsx`: request list/detail, approvals, withdrawal and health.
- `RequestsOverview.tsx`: request overview composition.
- `InboxDashboard.tsx`: home dashboard.
- `AssetWorkspace.tsx`: asset and real-estate-style division workspace.
- `EngineeringWorkspace.tsx`: Engineering workspace.
- `BusinessWorkspace.tsx`: shared registers, checklists, helpdesk and notifications.
- `FinanceWorkspace.tsx`: finance records, payroll and suppliers.
- `OperationsWorkspace.tsx`: work orders, maintenance, procurement and inventory.
- `DocumentWorkspace.tsx`: document hub.
- `DocumentTemplates.tsx`: editable blank templates.
- `DocumentReader.tsx`: private PDF/image/text reader.
- `DocumentUpload.tsx`: controlled upload UI.
- `DocumentHistory.tsx`: document timeline.
- `FieldReportHistory.tsx`: local field report history and sync.
- `queue.ts`: per-profile IndexedDB store.
- `local-files.ts`: local file storage.
- `field-attachments.ts`: field report upload/sync.
- `RoleExplorer.tsx`: local role catalogue and practice workspace.
- `role-catalog.ts`: implemented role and persona reference catalogue.
- `workspace-preferences.ts`: local UI preferences.
- `WorkspaceSettings.tsx`: settings UI.
- `DirectorSettings.tsx`: additional director settings.

### 9.2 Reusable UI families

`apps/web/src/design/PageParts.tsx` provides five page families:

- overview;
- collection;
- detail;
- workflow;
- reader.

Supporting components include:

- `PageLayout`;
- `FigureRow`;
- `Panel`;
- `Segmented`;
- `Chip`;
- `PageHero`;
- `HeroFigures`;
- `CountUp`;
- `CommandPalette`;
- `GlassProvider`;
- `SectionScope`;
- `LiquidSegmented`;
- `LensMark`;
- `EmptyState`;
- `OverviewPanels`.

Every module should use these surfaces and the shared module navigation rather than introducing a competing visual system.

### 9.3 CSS architecture

The only application CSS entry is `apps/web/src/style.css`. It uses:

```css
@layer tokens, base, chrome, surfaces, pages, accessibility;
```

Import layers:

- lab shared tokens;
- `base.css`;
- `chrome.css`;
- `surfaces.css`;
- `pages.css`;
- `accessibility.css`.

The token authority is `packages/lab/src/ui/tokens.css`. Duplicate CSS owners or duplicate variable/selector owners are an architecture violation.

Design characteristics:

- matte content surfaces;
- glass floating chrome;
- Inter variable font;
- red and indigo division identity;
- ink action buttons;
- reduced border noise;
- narrow/mobile navigation sheets;
- reduced motion;
- reduced transparency;
- forced-colour support;
- 320 to 1920px responsive behavior.

The Crossing mark and public assets exist under `apps/web/public/brand/xelra/`. They include SVG, PNG, favicon, manifest, logo, mark, and colourway assets.

Brand licensing remains owner acceptance, separate from local implementation.

## 10. Offline field report behavior

Offline field reports use:

- `BrowserStore` in `apps/web/src/queue.ts`;
- `Outbox` in `packages/lab/src/lib/offline-queue.ts`;
- `LocalFileStore`;
- profile-scoped IndexedDB databases;
- live profile RPCs for exact online identity verification.

Database name:

```text
xelra-field-<profile-owner>
```

Rules:

- one queue database per profile;
- queued data cannot silently leak across identities;
- the exact captured account profile must verify against the current live auth token;
- a later sign-in cannot submit a previous profile's local job as that user;
- local copies remain on failed operations;
- server confirmation removes only confirmed jobs;
- conflict information must remain visible;
- stale or replayed server state must fail closed.

The field report sync RPC is `sync_field_report`. The browser also allows `begin_file_upload` and `commit_document_upload` for private file operations.

## 11. Document behavior

The document hub has:

- a searchable/faceted document library;
- 25 blank editable templates;
- separate template, profile and draft state;
- session draft preservation;
- Markdown/text downloads;
- prefilled numbered drafts from templates;
- private file attachments;
- revisions;
- release approval;
- supersession;
- withdrawal;
- return/changes requested;
- acknowledgement;
- private reader.

The template draft limits are enforced at the UI and database boundaries. The document excerpt limit is 4096 bytes.

Template drafts are profile-specific. Editing or closing a template must not destroy another profile's or template's draft. A profile cannot create a document unless it has the create permission.

The reader supports:

- JPEG, PNG, WebP and PDF;
- zoom;
- PDF page navigation;
- thumbnails;
- download;
- copy document number;
- close/focus restoration;
- fallback for unsupported formats.

PDF policy must block remote frames and allow local object/blob URLs only under the production CSP.

## 12. Database architecture

The database is split into private schemas and an exposed narrow API schema.

### 12.1 Schemas

- `org`: divisions and people.
- `rbac`: roles, permissions, assignments, grants, effective permissions and impersonation.
- `hr`: people/leave/attendance/checklists and HR records.
- `fin`: finance settings, records, accounts and journals.
- `approvals`: requests, steps, decisions and delegations.
- `audit`: append-only hash-chained events.
- `docs`: controlled documents and uploads.
- `payroll`: payroll periods and lines.
- `work`: projects, records, checklists, tickets and internal workflow functions.
- `notifications`: delivery outbox and worker leases.
- `private`: operations heartbeats/meters.
- `api`: narrow browser RPC/view schema.
- `public`: service wrappers and foundation infrastructure functions.
- Supabase `auth` and `storage` remain provider-managed, with explicit local policy support.

Supabase settings expose `api` and not private base schemas. Maximum API rows are 50.

### 12.2 RBAC model

Roles are data, not application constants:

- `central_director`
- `director_eng`
- `staff`
- `finance_manager`
- `finance_officer`
- `hr_lead`
- `it_admin`
- `platform_support`
- `client`
- `contractor`
- `auditor`

Permission scopes:

- `own`: only the relevant person-owned record;
- `division`: only one assigned division;
- `all`: all scope for the specific permission.

Effective permissions are flattened into `rbac.effective` by assignments and grants. Assignment and grant triggers rebuild effective permissions. Active people, assignment dates, division, expiry and grant expiry determine authorization.

Set-based RLS is required instead of per-row function-heavy patterns.

Sensitive grants require:

- existing Director grant authority;
- a consent document for sensitive access when required;
- no sensitive grant through unauthorised application UI;
- database audit events.

### 12.3 Seeded role permissions

Central Director receives all-division project, document, approval, leave, records, audit, consent, grant and broad management permissions. Finance Manager is separate from Finance Officer and HR.

Engineering Director receives division-scoped projects, documents, payroll department approval and audit finding approval.

Staff receives narrow own leave and own document/HR/checklist permissions.

Finance Manager receives all-scope finance read/manage, journal post, payroll prepare and records.

Finance Officer receives finance read/manage and expense review.

HR Lead receives HR, people, leave approval and checklist management.

IT Admin receives `rbac.grant`, `attendance.export`, `ops.read` and helpdesk management. It is not granted payroll, finance, people or HR read permissions by its role bundle.

Platform Support receives only impersonation permissions and is operator-managed.

Clients, contractors and auditors have explicit roles but no blanket business permissions.

### 12.4 Audit

Audit events are append-only and hash-chained.

Each event contains:

- sequence;
- timestamp;
- actor;
- action;
- entity;
- entity ID;
- bounded JSON detail;
- previous hash;
- current hash.

Update/delete/truncate statements are blocked. Verification walks in sequence order and checks both previous-hash and recomputed event hash.

Live View as audit retains the real actor in `actor` and puts the viewed person in detail.

### 12.5 Approval lifecycle

An approval request has:

- kind;
- division;
- requester;
- payload;
- status;
- current step;
- timestamp;
- ordered steps.

Statuses include pending, approved, rejected and cancelled. Step statuses include waiting, approved, rejected and skipped.

Approval operations:

- validate active identity;
- lock the request and terminal state;
- check the decision principal;
- apply separation-of-duty and delegation rules;
- produce audit evidence;
- create or cancel notifications appropriately.

Withdrawal is creator/management controlled and cannot reverse already approved terminal work.

The request ladder for expenses uses scale-configurable thresholds. A generic low-value, review, department and central approval sequence is implemented. Finance record and payroll rejection/reopening behavior remains bounded.

### 12.6 Document lifecycle

Document states include:

- draft;
- in_review;
- released;
- superseded;
- withdrawn.

Numbering is a Dreniak division/project/type/revision structure. Concurrency is handled by the database's numbering logic. A released revision remains available until a replacement is released.

Private object keys are never exposed as public file URLs. A document descriptor is returned only after RPC authorization.

### 12.7 HR, registers and checklists

Implemented database areas include:

- contracts;
- leave entries and balances;
- attendance events;
- people workspace views;
- general registers;
- asset custody;
- checklist templates;
- checklist runs;
- tickets and ticket threads;
- suppliers;
- portfolios;
- appraisals, recruitment and benefit register boundaries.

No missing institutional policy is inferred. The database requires explicit user-authored fields and title/amount/rules where policy does not exist.

### 12.8 Finance

Finance uses whole UGX values with bounded lines.

The implementation includes:

- expense/requisition/invoice/supplier-bill/purchase-order records;
- project/supplier/document references;
- approval submission;
- reopening returned/withdrawn drafts;
- configurable chart of accounts;
- balanced journal posting;
- payroll periods and payroll shadow lines;
- effective-dated PAYE table support.

Statutory rates are not live owner-certified and must not be presented as production legal or tax data.

No real payment provider or bank feed is enabled.

### 12.9 Operations and notifications

The operations tables store:

- database/R2/hosting meters;
- heartbeat and keepalive records;
- backup and restore evidence;
- health readings.

Notifications use a persistent outbox with:

- quiet time;
- five-minute leases;
- retry attempts;
- cancellation;
- expiry;
- read state;
- link-only delivery.

Notification workers claim up to 20 records, retry failed delivery and prevent concurrent use.

## 13. Migration manifest

Forward-only migrations exist in this exact set of 22 files:

1. `20261126004620_infrastructure_security.sql`
2. `20261126004621_operations.sql`
3. `20261126005456_database_meter.sql`
4. `20261126065522_enhanced_spine.sql`
5. `20261126121521_approval_lifecycle.sql`
6. `20261126122932_approval_decision_evidence.sql`
7. `20261126213000_document_lifecycle.sql`
8. `20261127015005_application_workflows.sql`
9. `20261127015400_people_registers_checklists.sql`
10. `20261127015725_finance_workflows.sql`
11. `20261127021045_collaboration_and_local_evidence.sql`
12. `20261127070126_workflow_verification_hardening.sql`
13. `20261127112000_private_profile_images.sql`
14. `20261128134020_private_file_delivery.sql`
15. `20261129072443_phase_zero_lint.sql`
16. `20261130120000_auth0_identity_mapping.sql`
17. `20261201001000_hosted_security_advisors.sql`
18. `20261202090000_document_portal.sql`
19. `20261205123618_documents_view_invoker.sql`
20. `20261207110000_supabase_auth_identity_mapping.sql`
21. `20261207120000_supabase_auth_only.sql`
22. `20261207220000_view_as_impersonation.sql`

Migration rules:

- never edit an existing migration;
- never rename or reorder it;
- never delete it;
- add a uniquely timestamped later migration;
- compare PRs and main pushes against a complete base commit;
- reject missing or invalid migration baselines;
- normalize CRLF/LF before history comparison;
- migration parity does not prove hosted policy or provider acceptance.

The latest migration is the live View as boundary. It seeds Platform Support and impersonation feature state, disables `view_as` by default, denies protected targets and adds session-bound impersonation RPCs.

## 14. Supabase configuration

Local CLI configuration is in `supabase/config.toml`.

Key settings:

- project ID `xelra`;
- API port `54321`;
- database port `54322`;
- major PostgreSQL version `17`;
- exposed API schema `api`;
- max API rows `50`;
- Studio `54323`;
- local SMTP `54324`;
- 10 MiB local storage limit;
- auth JWT expiry 900 seconds;
- refresh-token rotation enabled;
- refresh reuse interval 10 seconds;
- signup disabled;
- anonymous sign-ins disabled;
- minimum password length 12;
- email confirmations enabled;
- TOTP/TFA config reference enabled;
- external providers disabled;
- Edge Runtime enabled.

Seed data is disabled. Local database setup must use disposable migrations and tests, never real identities.

## 15. Cloudflare Worker

Worker source is in `workers/edge/`.

### 15.1 Entry point

`index.mjs` routes:

- `/uploads/*` to the upload handler;
- `/files/*` to private file delivery;
- five-minute notification dispatch;
- twelve-hour monitoring schedule.

Schedules remain disabled until operations acceptance.

### 15.2 Private file delivery

`files.mjs` requires:

- approved application origin;
- GET or HEAD methods;
- Bearer caller JWT;
- file descriptor RPC authorization;
- safe object key;
- document or field-report kind;
- checksum/size verification when descriptor is verified;
- no-store caching;
- nosniff;
- attachment disposition.

PDF or private file bytes must not be made public by R2 custom domains.

Supported R2 bindings are:

- `DOCS`;
- `BACKUPS`.

### 15.3 Upload flow

Upload flow:

1. browser calls `begin_file_upload`;
2. database creates an upload record and target information;
3. browser uploads directly to the controlled private route;
4. browser calls `commit_document_upload`;
5. database verifies checksum/size and binds the upload to the document.

The Worker must not accept an arbitrary object key or public bucket URL.

### 15.4 Notifications

`notifications.mjs`:

- claims leased notifications through service RPC;
- enforces quiet time;
- sends only link-only mail;
- uses retries;
- reports success/failure back to the database.

Microsoft Graph app-only delivery is separate from user sign-in and remains disabled until tenant consent and mailbox scope are accepted.

### 15.5 Operations monitor

`monitor()`:

- records a keepalive heartbeat;
- records database capacity;
- reads infrastructure health;
- checks a recent `.dump.age` R2 object;
- fails monitoring if alerts cannot be delivered;
- sends alerts to a separately configured webhook.

No webhook or Graph delivery is enabled locally.

## 16. R2 and storage model

Four private R2 buckets are modeled:

- documents;
- screenshots;
- archives;
- backups.

Additional private state bucket is separate for Terraform state.

Rules:

- no public managed R2 domain;
- no public bucket URL;
- browser access goes through authenticated application/Worker flows;
- Terraform state uses separate keys and separate custody;
- application file operations do not store service keys in the browser;
- profile images use private Supabase Storage bucket `xelra-profile-images`;
- profile images are JPEG, maximum 256 KB;
- private profile-image path is `<auth-person-uuid>/avatar.jpg`.

## 17. Infrastructure model

### 17.1 Terraform provider

`infrastructure/terraform/` contains:

- Supabase project/settings;
- Cloudflare R2 buckets;
- R2 CORS;
- legacy standby Pages and Netlify resources retained for state migration;
- provider versions;
- variables and outputs;
- retention resources;
- Terraform tests.

The active frontend decision supersedes alternate-host resources. They must not cause DNS/domain or frontend publication.

For an existing Supabase project, set `existing_supabase_project_ref` and import `supabase_settings.production`. Do not reset a working database password merely to create a plan.

For a new project, only reviewed credentials may create a saved plan.

### 17.2 GitHub Terraform

`infrastructure/github/` manages:

- private repository;
- vulnerability alerts;
- selected GitHub Actions;
- disabled operations/release variables;
- repository/branch protection in `protection.tf`.

Branch protection should require `foundation-ci`, disallow bypass and force pushes, and restrict production infrastructure/recovery environments.

GitHub environment names:

- `production`;
- `operations`;
- `recovery`.

Environment approvals are not guaranteed by YAML alone; owner and account-plan checks apply.

### 17.3 Release model

Vercel's existing Git integration is the only frontend publication path. `main` is production. GitHub Actions performs tests and gates merge. No duplicate Vercel CLI deployment job should be added.

The provider-assigned application origin is recorded in Vercel configuration and must be independently verified. Custom domains and DNS are paused.

Hosted Preview deployments are retired. Synthetic profiles are not allowed in Preview or production builds.

Forward-only database migrations require a frontend forward-fix or rollback-compatible frontend; no destructive SQL rollback is accepted.

## 18. Vercel static release

`vercel.json` defines:

- no framework setting;
- install `npm ci --ignore-scripts`;
- build `npm run build`;
- output `out`;
- SPA rewrites for all known routes;
- noindex/follow policy;
- CSP;
- anti-framing and content sniffing headers;
- referrer policy;
- permissions policy;
- HTML no-cache behavior;
- fingerprinted asset immutable caching;
- no-store `release.txt`.

CSP includes only the app origin, configured Supabase origin, Worker origin, local blob frames and self assets. `object-src` is `none`; `frame-ancestors` is `none`.

The static app must include a genuine unknown-route 404 behavior.

Release identity must include `release.txt` and cache-control `no-store`.

## 19. CI and test model

GitHub `foundation-ci` runs:

1. complete Git checkout;
2. forward-only migration history;
3. Node dependencies;
4. Node/Python/lab tests;
5. infrastructure script checks;
6. type checks;
7. build;
8. Playwright Chromium with synthetic browser flows;
9. Terraform format/init/validate/test;
10. shell syntax validation;
11. Supabase start;
12. native PGlite/PostgreSQL migration tests;
13. Supabase local database lint.

PR and push work is concurrency controlled.

Database test workflow uses local test database URL `postgresql://postgres:postgres@127.0.0.1:54322/postgres`.

## 20. Test suite map

Node test files include:

- application workflows;
- approval lifecycle;
- auth session;
- design architecture;
- design CSS entry;
- docs truth;
- document lifecycle;
- document portal;
- document templates;
- edge;
- enhanced spine;
- file worker;
- local adapters;
- phase-zero lint;
- private file delivery;
- profile image policies;
- release manifest;
- role catalog;
- secret scan;
- static headers;
- Supabase auth identity;
- vercel production;
- View as impersonation.

Python tests include:

- database runner;
- migration-history tests;
- legacy inventory;
- approval race and native workflow scripts.

Database SQL tests include:

- application workflows;
- database meters;
- infrastructure;
- private file delivery;
- profile avatars;
- spine/RBAC.

Browser specs include:

- brand system;
- completion;
- Crossing system;
- design Omega;
- document reader policy;
- document templates;
- file access;
- modules;
- operations workspaces;
- role explorer;
- UI upscale;
- primary workspace.

Browser suites assert synthetic profile isolation, keyboard navigation, dialog behavior, narrow reflow, axe serious/critical findings, role visibility, template drafts, PDF frame policy and operation boundaries.

## 21. Current verified evidence

The latest recorded state in `docs/STATE.md` is 2026-12-08.

Recorded local evidence:

- 78 Node tests;
- 6 Python tests;
- 61 database lab checks;
- 73 Playwright Chromium tests;
- local browser suite passed with three workers and full parallelism;
- Omega 0 across 264 renderings;
- typecheck passed;
- build passed;
- infrastructure check passed;
- static headers passed;
- release/host regressions passed;
- palette checks passed;
- documentation checks passed;
- secret scan has 0 review/unpublished/published findings;
- 22 migration versions match hosted CLI migration-list parity through `20261207220000`;
- no migrations were applied to hosted Supabase during this work;
- no hosted real identities or business data were fabricated.

CSS evidence at the recorded state:

- six app sheets including entry;
- 28,453 bytes current app CSS;
- 0 duplicate variable owners;
- 0 duplicate selector owners;
- 0 hex values outside tokens;
- accessibility-only `!important` usage.

Build evidence:

- build gzip JavaScript was 220,678 bytes;
- below the 276,480-byte JavaScript budget;
- no development marker in production build.

Role/reference evidence:

- 11 seeded roles match actual migration definitions;
- 18 reference profiles include composed personas and planned Legal role;
- IT Admin can inspect sample profiles and role scope;
- role reference content contains no live identities or backend dependencies.

## 22. Verification boundaries and remaining work

These items are not complete simply because local tests pass:

- hosted Supabase migration/advisory acceptance;
- real Supabase Auth provisioning;
- individual person and auth-identity mapping;
- hosted RLS under real JWTs;
- hosted private file and R2 byte delivery;
- live profile image Storage acceptance;
- live View as claim verification;
- feature-switch activation;
- production Vercel origin verification;
- custom-domain/DNS/TLS readiness;
- Cloudflare Worker deployment;
- R2 binding and CORS validation;
- backup and encrypted restore acceptance;
- monthly restore proof;
- alert delivery;
- Microsoft Graph/mailbox consent;
- operations Cron acceptance;
- physical-device field capture;
- WebKit/safari evidence;
- brand font licensing;
- owner sign-off on module vocabulary;
- statutory tax tables;
- legal/tax review;
- real employee records and contracts;
- real supplier/payment data;
- real financial payment acceptance.

No hosted runtime state was added or changed by the latest recorded implementation update.

## 23. Module acceptance boundaries

### Requests

Submission, scoped decision, withdrawal and timeline behavior exists. Hosted owner acceptance remains.

### Projects

Project and milestone/progress basics exist. Complete engineering delivery lifecycle is not complete.

### Documents

Document template, draft, private reader and lifecycle tests exist. Hosted private R2 acceptance is missing.

### Field reports

Profile-scoped offline queue and local sync exist. Physical devices and real API acceptance remain.

### Engineering

Division project/document/request surfaces exist. Dedicated work-order costing, dispatch and contract certification do not.

### Asset Management

Registers, custody, condition, checklists and property portfolio surfaces exist. Recurring maintenance, spare parts and asset valuation lifecycles remain incomplete.

### People

People, leave, attendance and checklists exist. Full HR acceptance, real employee provisioning and owner policy review remain.

### Finance

Role-scoped records, requisitions, balances and journal workflows exist. Statutory, payment and real owner acceptance remain incomplete.

### Work orders

Project checklist runs are implemented. It is not a full work-order cost, dispatch or contract-certification system.

### Maintenance

Asset checklist runs are implemented. Recurring schedules and spare parts are not.

### Procurement

Purchasing drafts and supplier register are partially implemented. Purchase-order release, goods receipt and payment routing are not complete.

### Inventory

Equipment/custody/details exist. Stock movement and valuation do not.

### Real estate

Property/land portfolio records and surveys/values exist as register functionality. Leases and rent collection do not.

### Helpdesk

Private ticketing exists locally. External delivery and hosted support acceptance do not.

### Administration

Operations health and audit tools exist. Backup and alert acceptance remains.

### Settings

Browser/account preferences exist. Hosted profile media acceptance remains.

### Sample roles

The role/reference catalogue is complete enough for local reference and isolation tests. It must never be used to insert accounts or permissions.

## 24. Reference role and persona model

Implemented seeded role names:

- Central Director;
- Engineering Director;
- Staff;
- Finance Manager;
- Finance Officer;
- HR Lead;
- IT Administrator;
- Platform Support;
- Client;
- Contractor;
- Auditor.

Composed examples include:

- Engineer;
- Pro-Consultant;
- Team Lead;
- Asset Manager;
- Analyst;
- Surveyor.

Legal Consultant is planned/unassigned and must not be interpreted as an implemented role.

Job titles alone confer no role or approval authority. Project membership and explicit assignments determine specific access.

## 25. Backup and recovery model

The repository does not merely model backup scripts; it defines a gated operational process.

Backup requirements:

- consistent `pg_dump` snapshot;
- direct or session-pooler PostgreSQL TLS connection;
- never transaction pooling;
- age encryption to two public identities;
- ephemeral plaintext only on runner;
- encrypted `.dump.age` upload;
- checksum upload;
- read-back and verification;
- normal backup role cannot decrypt;
- no dump published as GitHub artifact;
- no dump copied to source.

Restore requirements:

- run an ephemeral disposable Supabase/Postgres stack;
- refuse non-loopback restore URLs;
- disable cron execution;
- decrypt and verify;
- restore with stop-on-error;
- verify actual foundation access rules;
- check business invariants where modules exist;
- fail closed if restore proof is incomplete.

Targets in the runbook are:

- one working day recoverable loss;
- one working day to recover;
- GitHub schedules are best-effort, not an SLA.

Health thresholds:

- backup older than 30 hours fails;
- keepalive older than three days fails;
- restore proof older than 35 days fails.

Retention:

- daily backup after 7 days;
- weekly after 28 days;
- monthly after 366 days.

Documents, audit archives and screenshots have no blanket age expiry.

Retention must not be enabled until Terraform review and backup evidence.

## 26. Security rules

### 26.1 Browser

- no service key;
- no real identity in local fixtures;
- no live auth mixing in development;
- no production synthetic switcher;
- no public R2 URL;
- no remote PDF frame;
- CSP and anti-framing headers;
- no broad CORS.

### 26.2 Database

- narrow API exposure;
- set-based RLS;
- active state checks;
- assignment/expiry checks;
- append-only audit;
- row locks and terminal-state guards;
- mutation triggers while impersonating;
- forward-only migrations;
- no real statutory or payment assumptions.

### 26.3 Worker

- origin checks;
- method checks;
- JWT forwarding;
- RPC authorization;
- safe object-key format;
- checksum/size verification;
- no public bucket proxy;
- separate service keys.

### 26.4 Infrastructure

- credentials in protected environment variables;
- separate R2 keys for state, backups and metrics;
- no secrets in build variables;
- no credentials in Terraform state committed to source;
- manual apply/plan review;
- no destroy command in normal runbook;
- no DNS/DNS cutover without explicit owner approval.

## 27. Environment variables

### 27.1 Public browser variables

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_FILES_ORIGIN`
- `VITE_APP_ORIGIN`
- `VITE_DEV_LOGIN`
- `VITE_DEV_PROFILES`

`VITE_PREVIEW_*` values are historical and must not be used to mix hosted environments. Hosted Preview is retired.

### 27.2 GitHub operations variables

- `INFRA_OPERATIONS_ENABLED=false`
- `APP_RELEASE_ENABLED=false`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `R2_ENDPOINT`
- `FILES_ORIGIN`
- `APP_URL`
- `AGE_PUBLIC_KEYS`
- `R2_BACKUP_BUCKET`
- `R2_BUCKETS`
- `DATABASE_CAPACITY_BYTES`
- `R2_CAPACITY_BYTES`
- `HOSTING_CAPACITY_CREDITS`

### 27.3 GitHub operations secrets

- `BACKUP_DATABASE_URL`
- `SUPABASE_SECRET_KEY`
- `R2_BACKUP_ACCESS_KEY_ID`
- `R2_BACKUP_SECRET_ACCESS_KEY`
- `R2_METER_ACCESS_KEY_ID`
- `R2_METER_SECRET_ACCESS_KEY`

### 27.4 Recovery secrets

- `AGE_SECRET_KEY`
- `SUPABASE_SECRET_KEY`
- read-only R2 restore access key and secret.

### 27.5 Cloudflare Worker variables

- `APP_ORIGIN`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Worker secrets:

- `SUPABASE_SECRET_KEY`
- `ALERT_WEBHOOK`
- `ALERT_SECRET`
- notification tenant/client/secret/mailbox values if accepted.

Never place a Supabase secret or R2 key in Vite build configuration.

## 28. Local setup

1. Install Node 22, npm and Python 3.11+.
2. Install Docker only if running local Supabase.
3. Run `npm ci --ignore-scripts`.
4. Start the app with `npm run dev`.
5. Open `http://127.0.0.1:3000`.
6. For synthetic profiles, configure `VITE_DEV_LOGIN=true` in `.env.development.local`.
7. Never copy real identities or provider credentials into `VITE_DEV_PROFILES`.
8. Run `npm run typecheck`.
9. Run `npm test`.
10. Run `npm run build`.
11. Run `npm run test:browser`.
12. Run `npm run infra:check`.

For Chromium:

```powershell
npx playwright install chromium
```

Database tests:

```powershell
python tests/run-database.py
supabase db lint --local --level warning --fail-on warning
```

Do not run Supabase reset or destructive database commands against a hosted project.

## 29. Rebuilding in a new repository

The reconstruction should proceed in this order:

1. Recreate package scripts and npm workspace structure.
2. Copy or recreate immutable migration history in exact forward-only order.
3. Implement schemas, RLS, approval lifecycle and audit chain first.
4. Implement narrow `api` views/RPC wrappers.
5. Add Supabase Auth identity mapping and profile RPC.
6. Implement document lifecycle and private file authorization.
7. Implement the React shell, authentication, module registry and page families.
8. Implement local synthetic profile mode behind explicit development guards.
9. Add local offline queue and private local file storage.
10. Add role reference catalogue and Role Explorer.
11. Implement document templates and private reader.
12. Implement operations, maintenance, procurement, inventory and real estate boundaries truthfully.
13. Add Worker file delivery and upload flows.
14. Add infrastructure definitions and CI without deploying or applying provider resources.
15. Add test suites and browser evidence.
16. Run all local verification.
17. Leave external acceptance explicitly unclaimed.

Do not implement blanket grants or local prototype auth shims in hosted migrations.

## 30. Reconciliation of blueprint versus current implementation

The original blueprint proposed Cloudflare or Netlify static hosting and historical Auth0/Entra ideas. Active implementation changed:

- Vercel is the sole frontend host.
- Supabase Auth is the sole application auth provider.
- hosted Preview is retired.
- local profiles are synthetic and never authenticate.
- Platform Support live View as exists with feature switch disabled.
- IT Admin reference profiles are separate and read-only.
- statutory tables and real provider acceptance remain incomplete.
- Cloudflare is retained for private file delivery and operations support.

No historical blueprint recommendation supersedes explicit decisions in `docs/decisions/`.

## 31. Non-negotiable documentation truth

Every reconstruction artifact must distinguish:

- implemented;
- locally tested;
- synthetic browser evidence;
- hosted migration parity;
- provider acceptance;
- owner acceptance;
- legal/tax acceptance;
- production deployment;
- backup acceptance;
- restore acceptance;
- DNS/TLS acceptance.

Never convert "passes" into "production-ready" without the relevant hosted evidence.

## 32. Final repository state

The current repository is consolidated around:

- one `main` branch;
- one design system named the Crossing System;
- one frontend host decision;
- one Supabase Auth implementation;
- one module registry;
- one CSS entry;
- one set of forward-only migrations;
- one private file Worker;
- one synthetic profile system;
- separate live View as and sample role systems.

The remaining work is external provisioning and owner acceptance, not foundational UI or migration invention.
