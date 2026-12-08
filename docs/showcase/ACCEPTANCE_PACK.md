# Acceptance pack — current boundary

Date: 2026-12-08. Local source changes and passing synthetic tests do not establish hosted acceptance. Run commands only against the intended local/disposable environment until a separately authorised hosted review. No deployment, DNS, hosted migration or provider enablement is included here.

| Gate | Owner | Command or concrete review | Expected evidence / status |
|---|---|---|---|
| Reference integrity / exact money | Engineering | `node --test tests/showcase-reference.test.mjs tests/document-templates.test.mjs tests/money.test.mjs` | Version, bounds, preserved scope and rounding/allocation assertions pass. |
| Types / application / build | Engineering | `npm run typecheck`, `npm test`, `npm run build` | All tests pass; production development markers absent; bundle within existing cap. |
| Browser reference flows | Engineering | `npm run test:browser -- tests/browser/showcase-reference.spec.ts tests/browser/operations-workspaces.spec.ts` | Draft preservation, no browsing writes, role restrictions, responsive axe evidence. |
| Broad UI / design | Engineering | `npm run test:browser`, `npm run design:omega`, `npm run check:palette:strict` | Full browser suite and unchanged Omega/palette gates pass. |
| Infrastructure / credentials | Engineering | `npm run infra:check`; `node scripts/audit/secret-scan.mjs --remote XELRA --tree` | Existing checks pass; no unresolved secret findings. |
| Actual migration policy tests | Database operator | `python tests/run-database.py` with TEST_DATABASE_URL set to a disposable loopback database prepared from immutable migrations | All actual SQL policy tests pass; this is not a genuine Auth JWT matrix. |
| Supabase lint | Database operator | `supabase db lint --local --level warning --fail-on warning` with the local Supabase stack running | No warnings; unavailable stack must be reported, never counted as a pass. |
| Reference/policy acceptance | Directors, process owners, legal reviewer | Review downloaded procedures and policy drafts, approve roles, evidence and country-specific wording | Recorded acceptance/version; no reference is pre-accepted. |
| Amendment 1 controls | Engineering and owner | Future country primitive, ladder-version, reporting-date and archive regression cases | Planned; settings and database extensions must exist before acceptance can run. |
| Genuine-JWT access matrix | Security / database operator | Batch 12 must supply the local Auth-created-user matrix and executable hosted acceptance entry point | Planned; existing PGlite claim shims are insufficient. |
| Private files and backups | Operations owner | Existing RUNBOOK/VALIDATION plus batch 12 local binding and restore evidence | Hosted origin/JWT/R2 and encrypted read-back/restore proof still required. |
| Provider consent / statutory sources | Authorised provider and legal/finance owners | Verify official sources, effective dates and consent before acceptance | All new rates empty/unaccepted; new connectors remain disabled. |

The requested hosted RLS/file acceptance command entry points are not implemented yet; this pack deliberately does not list a nonexistent script as executable. Later batches must add and test them before replacing this boundary.

Batch 2 country checks: `node --test tests/country.test.mjs tests/country-backend.test.mjs tests/country-configuration.test.mjs tests/country-scope.test.mjs` and `npm run test:browser -- tests/browser/country-workspace.spec.ts --workers=1`. These cover current roles, denied principals, View as write blocking, stale versions, privacy, filtering before caps, London daylight saving, draft recovery and accessible controls. Ladder/report/archive checks remain planned.

Hosted country acceptance requires separately reviewed application of both new country migrations, then real-user allowed/denied RPC and regional-view checks. The merged frontend uses the previous RLS-protected snapshot views when the country RPCs are absent; country controls remain unavailable until both APIs exist. Permission, authentication and network errors still fail explicitly. No hosted migration or publication occurred during this batch.
