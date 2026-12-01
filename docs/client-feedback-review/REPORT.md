# XELRA Client Feedback Review

## Executive summary

| Point | Verdict | Evidence |
| --- | --- | --- |
| 1. Pale, needs iPhone glass feel | Valid in part | The app has restrained glass on a few controls and quick actions, but mostly flat surfaces, small radii and neutral blue grey tones. Existing blur is documented in `apps/web/src/workspace-theme.css:37-53` and `workspace-theme.css:214-215`. |
| 2. Functionality lagging | Valid | The Master Plan is broader than the delivered first-release implementation. Major areas such as recruitment, full payroll, accounting, bank feeds, AI, SharePoint and legacy migration are absent or in progress. |
| 3. Feels caved in | Valid | The shell is coherent, but pages are sparse, mostly table and form based, and lack role dashboards, work breakdown, asset lifecycle, task timelines and rich drill downs. |
| 4. No division difference | Valid | `ENG`, `AMG` and `COR` are real division values and lenses exist, but navigation and work surfaces remain shared and many routes do not create a distinct Asset Management or Engineering experience. |
| 5. Document portal does not exist | Valid as perception | A real document lifecycle and table centre exist locally, but it is a minimal document table, not a portal. It is absent from the preview as an authenticated usable surface. |

## What the client probably saw

The Vercel preview root, documents, projects, finance and admin routes all return the SPA shell. Direct route probes returned HTTP 200 for known routes and HTTP 404 for an unknown route: `https://xelra-eight.vercel.app/documents`, `/projects`, `/finance`, `/admin` and `/not-a-real-route`. The preview HTML is 598 bytes and exposes the application bundle and Auth0 login. Vercel response headers show Auth0 and Supabase domains plus the Worker origin. The preview returned real 404 behavior for an unknown path.

The preview requires Auth0. The triple-click development profile switcher does not appear on the preview, and only the Auth0 sign-in button is visible. Therefore the client could not enter the preview through the synthetic profile. This is not local synthetic data. It is a real hosted sign-in boundary.

The local synthetic build is accessible and contains the documents route. A synthetic director can navigate to `/documents`, create drafts, filter, submit, release and revise documents, and view history. Real private file download and upload are not claimed in the synthetic preview. Local document upload is the private live path only. This is evidenced by `apps/web/src/DocumentWorkspace.tsx:44-51`.

The preview configuration points to a live Supabase project and Auth0, and CSP also points to `https://xelra-edge.xelra-hamba.workers.dev`. The Worker exists, is reachable, and rejects an unauthenticated file request with HTTP 401, which is correct. It is not possible to confirm hosted Auth0 tenants, hosted migrations, R2 objects or live file delivery from this investigation.

The likely perception is a normal unauthenticated or unprovisioned preview shell, not a functioning portal or operational demo. If the client did receive a synthetic sample, it was a thin local walkthrough with seeded records, not a complete platform. Deployment evidence is captured in `screenshots/preview-login.png`, `preview-desktop-documents.png`, `preview-mobile-documents.png`, and the local route screenshots.

## Scope evidence

The first-party scope document is `XELRA Master Plan.docx` at the repository root. It sets an end of January 2027 delivery deadline and states that the client selected the People and HR, Finance and Projects areas in the first release. It also names recruitment, employee records, leave, attendance, timesheets, payroll, benefits, company equipment, quotations, client invoicing, expense claims, requisitions, project budgets, bank reconciliation, cash flow, tax, fixed assets, the company and client document centers, communication, field reporting, external workspaces, AI, SharePoint, accounting, bank feeds, mobile money and e-signature. The searchable extracted plan is represented by `C:\Users\PROBOOK\AppData\Local\Temp\xelra-master-plan.txt`, which is outside the deliverable and cannot itself be cited as repository evidence.

Supporting scope and status:

- `XELRA_BLUEPRINT.md:1-12` is the integrated product authority.
- `docs/IMPLEMENTATION.md:1-74` distinguishes implemented, in progress and hosted acceptance boundaries.
- `docs/BLUEPRINT_STATUS.md:79-198` lists people, recruitment, payroll, finance and integration gaps.
- `docs/CURRENT_STATE.md:13-46` lists complete and remaining boundaries.
- `docs/batches/private-file-delivery.md` describes the private file batch.
- `docs/batches/document-lifecycle.md:3-13` explicitly says R2 upload and hosted acceptance remain separate.

## Promised Scope Register

| ID | Promised scope | Source | Implementation status |
| --- | --- | --- | --- |
| S01 | Staff, director, external and IT profiles with permissions | Master Plan role decisions and blueprint sections 5, 6 | In progress locally, real provisioning not accepted |
| S02 | Approvals for leave, expenses, purchase and document release | Master Plan first release and blueprint 6.1 | Core lifecycle complete locally |
| S03 | Employee records, contracts, leave, attendance, timesheets and recruitment | Master Plan first-release People module | Basic registers locally, recruitment and full people administration absent |
| S04 | Payroll, benefits and statutory tax | Master Plan first-release People and Uganda scope | Shadow PAYE primitive only |
| S05 | Quotations, client invoicing, expenses, requisitions and supplier bills | Master Plan first-release Finance module | Partially represented by generic forms and records |
| S06 | Project budgets, actuals, planning, tasks and forecasts | Master Plan first-release Projects and operations | Read model and basic milestones; full planning absent |
| S07 | Bank reconciliation, cash flow, tax and fixed assets | Master Plan Finance module | Lab shadow matcher only, no live ledger or fixed asset module |
| S08 | Company and client document centers | Master Plan and blueprint 6.2 | Metadata lifecycle locally, private transport locally implemented, hosted and portal features incomplete |
| S09 | Staff and client communication | Master Plan and blueprint 6.6 | Project messages and helpdesk threads partial |
| S10 | Field reporting PWA with offline photos | Master Plan field reporting section | Local queue, photo compression and sync implemented; physical and cold start acceptance incomplete |
| S11 | Helpdesk and IT administration | Master Plan platform scope | Generic ticket and health UI locally |
| S12 | Notification service and email | Master Plan integrations | Outbox and Worker source implemented; tenant delivery unaccepted |
| S13 | Audit, reports and accountability metrics | Master Plan and blueprint 6.4 | Append-only chain and exports locally; external anchors absent |
| S14 | Client, contractor and auditor workspaces | Master Plan External users | Database gates and partial synthetic homes, full external workspaces absent |
| S15 | AI assistant | Master Plan AI assistant | Untouched |
| S16 | Microsoft 365, SharePoint and OneDrive | Master Plan selected integrations | Graph notification source only |
| S17 | Accounting package, bank feeds, mobile money and e-signature | Master Plan selected integrations | Untouched or disabled |
| S18 | Engineering and Asset Management standalone use | Master Plan role and module decisions | Division lenses and shared navigation; no standalone module |
| S19 | Legacy document migration | Blueprint | Untouched |
| S20 | Asset lifecycle, maintenance and work order capability | Mature operations interpretation and blueprint Asset Management module | Generic custody only |

## Functionality Matrix

The machine-readable matrix is [functionality-matrix.csv](./functionality-matrix.csv). It contains the per-feature frontend, backend, data, test, preview and effort assessment.

## Visual and design findings

### What exists

- Brand typography, modular type and red and indigo division identities are defined in `packages/lab/src/ui/tokens.css:1-31`.
- Light and dark themes exist in `apps/web/src/workspace-theme.css:1-12`.
- Some glass is real, especially buttons and quick actions. There is blur and saturation in `workspace-theme.css:37-53` and `214-215`.
- The application has a restrained rail, grid background, 44 pixel controls, dark mode and mobile bottom navigation.

### What is missing

- The visual system is still largely flat and neutral. Most surfaces use 2 to 4 pixel radii and opaque surfaces. Existing 12 to 18 pixel mobile surfaces are limited to settings.
- The desktop background is subtle or pale, with limited vibrant refractive depth behind glass.
- The business screenshot shows a blueprint style rather than an immersive iPhone glass treatment. See `screenshots/desktop-inbox-light.png` and `screenshots/desktop-inbox-dark.png`.
- The theme is strongly blue-grey in the workspace, while division identity is mostly the lens control and small brand marks. Engineering and Asset Management are not clearly differentiated.
- The button glass effect is applied broadly, but dense tables and panels do not receive a coherent elevation hierarchy.
- Primary surfaces have low saturation. This causes the pale perception even though test text contrast is acceptable.

Contrast and token evidence:

- The shared text token is `#111111` on `#f7f7f5`, while muted text is `#5a5a58` on paper, documented in `packages/lab/src/ui/tokens.css:5-8`.
- Dark text is `#f7f7f5` on `#080808`, with adjusted lens tints in `tokens.css:29-31`.
- Workspace light text is `#233441` on `#f3f5f7`, muted `#596c79`, and dark text is `#e4ecf1` on `#111c25`, in `workspace-theme.css:1-12`.
- The no-media backdrop fallback is handled by `workspace-theme.css:55-67`.
- Reduced motion is handled in `tokens.css:39` and mobile design rules continue in `workspace-theme.css:330-442`.

### iPhone glass gap

The design needs translucent surfaces, brighter controlled backgrounds, inner highlights, thin luminous borders, stronger shadows, larger elevation radii and spring-like but restrained motion. It should also provide solid surfaces when backdrop filter, reduced transparency or strong contrast is requested. The concrete proposal is [design-token-proposal.css](./design-token-proposal.css).

Apply it in this priority:

1. Dashboard hero, summary cards and quick action cards.
2. Command palette and dialogs.
3. Approval cards and request detail panels.
4. Document history, upload and file panels.
5. Settings cards and finance chart cards.
6. Mobile navigation and profile menu.

Performance risks are continuous blur on large full-page surfaces and low-end device GPU cost. Accessibility risks are poor contrast over dynamic images and overuse of glass as the only semantic state. Use the existing explicit status words and icons. Safari needs the existing WebKit prefix.

## Findings point 1

The pale perception is accurate. The existing implementation already solves some of the technical glass requirements, but it uses narrow, blue-grey surfaces and flat dense containers. It does not establish the vibrant, refractive visual hierarchy implied by iPhone glass. This should be improved through depth and vibrancy, not by lowering text contrast or adding uncontrolled transparency.

## Findings point 2

The core vertical slices are more complete than a mockup, but they are not complete platform modules. Evidence:

- Approval lifecycle, scoped history, withdrawal and audit are implemented and tested.
- Projects exist as read and edit models, but not full project workspaces.
- People, finance and registers exist as thin record shapes.
- Field queue and private file delivery have real local implementation.
- Recruitment, full payroll, live accounting, bank feeds, AI, SharePoint and legacy document migration are absent or explicitly remaining.

The root test suite passed 55 Node tests, 6 Python tests and 61 lab tests. Playwright passed 22 Chromium tests. Typecheck and infrastructure checks passed. These are local checks, not hosted acceptance.

## Findings point 3

The app feels sparse because most pages expose a few cards or a table. It lacks a unified role dashboard, project drill downs, asset work orders, task timelines, calendars and report packs. The navigation has Inbox, Projects, People, Documents, Finance, Settings, Field reports, Helpdesk and Administration. There is command search and a mobile navigation, but no global breadcrumb or notification center at every depth.

### Depth Backlog

| Priority | Capability | Tag | Evidence of need | Effort |
| --- | --- | --- | --- | --- |
| 1 | Role home dashboards with workload, approvals, overdue items and recent activity | Quick Win | Existing Inbox and operational overview are thin | M |
| 2 | Project workspaces with tasks, milestones, budgets, risks, RFIs, documents and activity | Core Build | Only project read model and basic messages/milestones | XL |
| 3 | Asset register with custody, lifecycle, category, location and condition | Core Build | `work.asset_custody` exists, but no fixed asset lifecycle | XL |
| 4 | Maintenance plans, inspections, work orders and schedule calendar | Core Build | No asset-specific module | XL |
| 5 | Approvals inbox with SLA, delegation and bulk safe actions | Core Build | Core approval exists, bulk and undo absent | L |
| 6 | Field report list with photos, issues, follow ups and map or location context | Core Build | Text and photo queue exists | L |
| 7 | Documents with folders, breadcrumbs, previews, versions and check in | Core Build | Minimal list and lifecycle only | XL |
| 8 | Finance project and cash views with invoices, bills, payments and forecasts | Core Build | Thin finance record and reconciliation evidence | XL |
| 9 | Company calendar for leave, site visits, maintenance and milestones | Quick Win | Untouched | L |
| 10 | Global search and filterable reporting packs | Core Build | Document search and command palette exist; global search absent | L |
| 11 | Comments, attachments and activity threads across projects and work | Quick Win | Project messages and helpdesk messages partial | L |
| 12 | Audit trail, data exports and archive review in the UI | Core Build | Chain and export primitives exist | L |
| 13 | Supplier and contractor registers, contracts and performance | Strategic | Supplier permissions exist without a full module | XL |
| 14 | Depreciation, valuation and asset ownership history | Strategic | Explicitly absent | XL |
| 15 | AI assistant with internal context and approvals | Strategic | Explicitly untouched | XL |

## Findings point 4

The division model is real in the database and navigation lens. `Division` is `ENG | AMG | COR` in `apps/web/src/data.ts:1-3`. The rail and lens are in `main.tsx:303-319` and `816-838`. Permissions include division membership and `view.combined`. The shared snapshot can include projects, documents, people and records by division.

Where the divisions are currently equal:

- Same Projects page and generic project record.
- Same Documents lifecycle.
- Same Finance page.
- Same People and approval screens.
- Same lens switcher and navigation.
- Same status, form and table components.

Where they differ:

- Engineering and Asset Management have separate lens filters.
- The brand split mark and lens accent change red or indigo.
- Projects, documents and requests carry a division field.
- Synthetic sample data and permissions can limit a profile to Engineering or Asset Management.

This is insufficient because it is a filter over shared modules, not separate platforms. The client is accurate.

### Division Differentiation Architecture

Engineering landing dashboard:

- Project delivery, design milestones, drawings, BOQs, RFIs, site supervision, certificates, technical approvals and design issues.
- Engineering project vocabulary and status.
- Navigation: My work, Projects, Designs and drawings, BOQs, RFIs, Site supervision, Certificates and shared services.

Asset Management landing dashboard:

- Assets, facilities, maintenance, work orders, inspections, condition, lifecycle, valuation and custodians.
- Asset register is the primary entity, not generic projects.
- Navigation: Assets, Facilities, Maintenance, Work orders, Inspections, Lifecycle, Shared services.

Shared services:

- People, documents, approvals, finance, helpdesk, notifications and audit remain shared at the platform layer.
- Documents and finance are partitioned by owning division and project or asset scope.

Schema additions required:

- Division landing configuration and module enablement.
- Engineering entities: disciplines, drawings, drawing revisions, BOQs, BOQ lines, RFIs, certificates and site diaries.
- Asset entities: asset, asset category, location, facility, custodian, lifecycle event, maintenance plan, work order, inspection and condition score.
- Asset work order and maintenance state machines, valuation and depreciation history.

Route additions required:

- `/engineering`, `/engineering/projects/:id`, `/engineering/drawings`, `/engineering/boq`, `/engineering/rfis`, `/engineering/certificates`.
- `/assets`, `/assets/register`, `/assets/:id`, `/assets/maintenance`, `/assets/work-orders`, `/assets/inspections`, `/assets/lifecycle`.
- Keep `/documents`, `/approvals`, `/finance`, `/people` and `/help` as shared services.

Permissions and RLS must add entity ownership and module scope. Do not use browser-only filtering.

## Findings point 5

The route is real, but the portal is not.

The document UI exists in `apps/web/src/DocumentWorkspace.tsx:8-58`. It has:

- Search and status filter.
- Create draft.
- Table list with copy number and history.
- Submit, release, revise and withdraw actions.
- Local synthetic upload and live private download controls.
- Pagination.
- Saved filter state and keyboard navigation.

It does not have:

- A folder tree or breadcrumb.
- Grid view.
- Drag and drop upload.
- Upload progress or resume.
- PDF or Office preview.
- Bulk upload or bulk actions.
- Full metadata model or tagging.
- Version history in a rich document viewer.
- Check-in and check-out.
- Per-document share links with expiry.
- Comments.
- Retention rules.
- Templates.
- Legacy migration.
- SharePoint or OneDrive.
- An external client document center.

The database and lifecycle:

- The 17 migrations include `docs.files`, `docs.uploads`, counters and document lifecycle migration `20261126213000_document_lifecycle.sql`.
- `docs/files` and document lifecycle code are in `20261126065522_enhanced_spine.sql:244-476`.
- Private upload reservation is in `20261128134020_private_file_delivery.sql:5`.
- RLS and lifecycle policies are migration and PGlite tested.

The Worker:

- Download endpoint is `/files/{documentId}` and field endpoint `/files/field/{fieldReportId}` in `workers/edge/files.mjs:6-44`.
- Upload endpoint is `/uploads/{uploadId}` in `workers/edge/uploads.mjs:62-106`.
- It requires a bearer JWT, allowed origin, exact method and caller RPC authority.
- It validates file size, MIME type, signature and SHA-256, stores immutable R2 bytes and verifies after storage.
- It uses R2 binding `DOCS` and bucket `xelra-documents` in `workers/edge/wrangler.toml:10-12`.
- Live upload/download acceptance is separate from source implementation.
- `curl` returned HTTP 401 with `Sign in first` for the file URL. This confirms auth enforcement, not hosted delivery success.

The preview points at the Worker in CSP and has live Supabase variables. However, no browser user credentials or live R2 object were available. Hosted delivery is therefore UNVERIFIED.

Which explanation applies:

1. It truly does not exist: only partly true. A lifecycle centre exists locally.
2. It exists but is unlinked or hidden: no. It is linked as Documents when permission and data allow.
3. It exists locally but preview lacks backend: true for the client-facing preview. Auth and hosted migrations are the barriers.
4. It exists but too minimal: strongly true. It looks like a table of records, not a portal.
5. Auth or environment blocked access: true. The preview has Auth0 and the route is not usable without a hosted profile.

## Document Portal Gap Map

| Capability | Current | Required action | Priority |
| --- | --- | --- | --- |
| Top-level entry | Present in navigation by permission | Make Documents a stable product area with zero hidden empty shell | Next review |
| Division and project scope | Division lens and project field | Add project and asset library roots | Next review |
| Folder tree and breadcrumbs | Absent | Add folder model and route breadcrumbs | Core build |
| Grid and list | Table only | Add persisted grid and list views | Quick win |
| Drag and drop upload | Absent | Add upload queue, progress and retry | Core build |
| PDF image Office preview | Absent | Add type-specific preview and fallback download | Core build |
| Version history | Lifecycle history only | Add file version, diff metadata and supersession viewer | Core build |
| Locking | Absent | Add check-in, check-out or optimistic lock | Strategic |
| Metadata and tags | Basic title type excerpt project division | Add owners, custom metadata, tags and retention | Core build |
| Search | Number and title server search | Add metadata full text pagination and filters | Core build |
| Permissions | Lifecycle scope and role permission | Add per-document ACL and inherited scope | Core build |
| Share links | Absent | Add signed short lived share RPC and audit | Strategic |
| Approval linkage | Lifecycle release actions | Link formal approval instances and comments | Core build |
| Comments | Absent | Add document thread and mentions | Core build |
| Audit | Lifecycle event chain | Expose filterable document audit timeline | Core build |
| Retention | Absent | Add retention class and legal hold | Strategic |
| Templates | Type codes only | Add templates and controlled starter documents | Quick win |
| Legacy migration | Untouched | Build inventory classification review and ingestion | Strategic |
| Virus and malware | Signature validation only | Add approved scanning provider and quarantine | Before go-live |

## Cross-cutting risks

### Security

- Auth0 ID mapping, permissions and RLS are implemented in migration `20261130120000_auth0_identity_mapping.sql`, but real hosted mapping and MFA are unverified.
- Keep service secrets only in the Worker secret store and never in VITE variables.
- The public Supabase key is publishable and must remain publishable.
- RLS, direct table denial and append-only audit are covered locally.
- Hosted migrations and advisory findings are unaccepted. Security is stronger in source than in production evidence.
- Private upload and download are user-JWT checked. No public R2 URL is used.

### Performance

- The production bundle passes the 250 KB initial JavaScript gate, according to repository checks.
- Route-level React lazy loading exists for the major workspaces.
- Large page-level blur, repeated backdrop filters and translucent full-screen backgrounds can hurt low-end devices.
- Limit blur to 14 to 24 pixels and only elevation surfaces, not whole app roots.
- Profile and data volume may reveal table pagination and long sidebar issues not covered here.

### Accessibility

- Playwright and axe passed local serious and critical checks at desktop and 320 to 375 pixels.
- The app has keyboard command navigation and focusable table regions.
- Glass must not replace status words or icons.
- The proposal includes strong contrast fallback and forced-colour support is still UNVERIFIED.

### Mobile

- 390 and 320 pixel captures and browser tests passed locally.
- iPhone offline storage eviction and physical Safari behavior remain UNVERIFIED.
- Camera capture and background sync remain incomplete.

### Deployment parity

- Preview and production use `VERCEL_ENV` to choose Supabase variables.
- Development switchers are excluded from production by build markers.
- Local server and preview do not prove hosted migration or RLS parity.
- Netlify fallback is static only and remains disabled until acceptance.

### Observability backups and operations

- Worker operations code and backup scripts exist, but hosted schedulers, alert delivery and restore are UNVERIFIED.
- Infra checks pass locally.
- R2 lifecycle, encrypted backup custody and restore drills are not accepted.

## Prioritized remediation roadmap

### Before the next client review

| Item | Effort | Dependency | Point |
| --- | --- | --- | --- |
| Obtain real hosted login and provision one real staff profile | Human/ S | Auth0 tenant and Supabase mapping | 2, 5 |
| Demonstrate a real document lifecycle and private file upload/download | M | Hosted migration, R2 and Auth0 | 5 |
| Replace the pale neutral dashboard hierarchy with a controlled glass token pass | M | Design approval | 1 |
| Add distinct Engineering and Asset Management landing pages | L | Division routes and seed data | 4 |
| Add an asset register demo as the AMG landing | L | Asset schema or strong read model | 4 |
| Upgrade document table to a document portal shell with folder tree, grid/list and metadata | XL | Schema and portal components | 5 |
| Add project detail depth, tasks, milestones and activity | L | Project schema and UI | 3 |
| Add a visible document entry and demo data to the preview | S | Real Auth0 account or synthetic preview env | 2, 5 |

### Before go-live

| Item | Effort | Dependency | Point |
| --- | --- | --- | --- |
| Complete hosted Auth0 MFA, provisioning and revoked session acceptance | XL | Tenant and Supabase access | 2 |
| Complete RLS, migrations and native hosted role/file tests | XL | Supabase host access | 2, 5 |
| Complete document portal preview, version, ACL, comments and retention | XL | Schema and Worker | 5 |
| Add malware quarantine and file validation controls | L | Approved scanner | 5 |
| Complete people, payroll and leave accounting with approved statutory tables | XL | Finance and legal sign-off | 2 |
| Complete supplier, requisition, invoice and journal settlement | XL | Finance decision | 2 |
| Complete Engineering and Asset Management modules | XL | Divisional discovery sign-off | 4 |
| Complete notifications, backups, restore drill and observability | XL | Provider credentials | 2 |
| Complete mobile physical and accessibility acceptance | L | Devices and credentials | 1, 3 |

### After go-live

| Item | Effort | Dependency | Point |
| --- | --- | --- | --- |
| Legacy document inventory and migration | XL | Legacy corpus and owner review | 5 |
| SharePoint OneDrive and Microsoft calendar integration | XL | Tenant consent | 2 |
| Accounting package and live bank feeds | XL | Provider contract | 2 |
| Mobile money and payment providers | XL | Commercial and provider approval | 2 |
| AI assistant and internal context | XL | Data policy and model gateway | 2 |
| External client contractor and auditor portals | XL | Auth and legal boundaries | 2, 3 |
| Asset maintenance, work order and depreciation modules | XL | Asset data | 4 |

## Blocked / needs human

1. Auth0 hosted credentials and a real provisioned XELRA person are required to verify the preview as a signed-in user.
2. Supabase hosted migration and RLS acceptance requires approved database credentials and explicit migration approval.
3. Cloudflare R2 upload and download need live hosted credentials and approved test files. Do not place real client identities or secrets in test files.
4. Microsoft tenant consent, Graph mailbox and Auth0 tenant owner action are required for notification delivery.
5. Finance approval is required for statutory PAYE tables and payroll production behavior.
6. A named Asset Management owner must confirm asset entities and processes.
7. A named Engineering owner must confirm drawings, BOQs, RFIs and certificates.
8. Legacy document corpus, classification owners and retention rules are required.
9. SharePoint, accounting, bank, payment, e-signature and AI providers require commercial and account decisions.
10. DNS, TLS and production host acceptance require explicit human approval.

## UNVERIFIED

- Whether the client saw a different deployed commit.
- Whether the Vercel preview has a live working Auth0 profile.
- Whether hosted Supabase migrations are fully applied.
- Whether R2 contains live files or is correctly configured.
- Whether private upload or download completes over hosted Auth0 JWT.
- Whether production document search and lifecycle work with real data.
- Whether Graph notifications are delivered.
- Whether backup restore, schedulers and alert delivery work in hosted environments.
- Whether Netlify fallback is enabled or equivalent.
- Whether Safari iPhone storage, upload and offline sync work physically.
- Whether every role, volume and browser has acceptable UX.
- Whether data location, privacy and legal approvals are complete.
