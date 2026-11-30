# Phase Zero autonomous delivery scope — 29 November 2026

**Later execution:** [30 November provider bootstrap](phase-zero-provider-bootstrap.md) records the remote state setup, applied GitHub safeguards, existing-resource imports and current blockers. The inventory below is the earlier audit snapshot.

This is a current access and execution assessment of the supplied deployment checklist. It supplements [CURRENT_STATE](../CURRENT_STATE.md) and the [runbook](../../infrastructure/RUNBOOK.md). It does not close Phase Zero or certify production.

The owner confirmed the existing `hamba16/XELRA-BD` repository and Supabase project `rbtuoavhxyflxzdexhke` as production targets. Cloudflare access was verified for the owner's nominated account. The starting checkout was clean on `preview/development-profiles`, commit `7d9f07e`; remote `main` was `b8a36975cff4dcf4706f334bbf4a5869d4f94252`.

## Amount of work that can be autonomous

Implementation, configuration preparation, repeatable testing, deployment execution and evidence collection can be automated across all twelve checklist areas. Final acceptance still depends on named accounts, approved infrastructure plans, real identity/tenant consent, recovery custodians and physical-device evidence. A percentage would be misleading: one missing credential or approval can block several dependent areas.

The useful delivery boundary now is Phase Zero: establish the local Supabase checks, repair CI, reconcile existing provider resources, prepare the production configuration, then execute approved deployment and recovery checks. Later finance, people, external-workspace and integration modules remain behind the phase gate. They require separate module scopes and the blueprint's ten-artifact acceptance standard.

| Workstream | Work the agent can carry out | Verified access / remaining dependency |
| --- | --- | --- |
| 1. Accounts and providers | Inventory accounts, verify target IDs/regions and prepare configuration | Supabase, GitHub and Cloudflare access verified. Funding, entitlements and Microsoft/Netlify access remain to be established. |
| 2. Supabase | Validate all migrations locally, inspect hosted state/advisors, prepare migration rollout, run hosted allow/deny tests after approved provisioning | Target is active in `eu-west-1`, PostgreSQL `17.12.0.000`. Hosted migration history and XELRA application schemas are empty. MCP works; CLI has no management access token. Existing project must be reconciled with Terraform before applying the runbook. |
| 3. GitHub | Prepare/apply reviewed repository safeguards and environments, configure supplied secrets without printing them, verify CI and remote refs | Owner credential has admin access. Repository is public, `main` unprotected, rulesets/environments absent, repository variables/secrets absent. Workflow token defaults are already read-only. Reviewer identities and private-repository plan support are unresolved. |
| 4. Terraform state | Bootstrap private state storage, import existing resources, prove locking, generate/review saved plans and encrypt state copies | Terraform 1.14.0 and locked providers validate. State bucket is absent from the account bucket inventory; no bucket-scoped state credentials or approved backend are available. Do not apply a create plan over existing Supabase/buckets. |
| 5. Hosting and DNS | Provision approved static hosts, generate headers, probe TLS/routes/cache/404 and run an approved cutover/rollback | Cloudflare Pages project list is empty; `xelra.dreniak.com` resolves NXDOMAIN. Netlify access, DNS authority and reviewed host targets are needed. No zone or mail-record change is authorised by a guessed target. |
| 6. Release pipeline | Build one artifact, check its manifest, deploy through the restricted workflow and verify rollback artifact | Source exists. Release flag is absent, so workflow gating currently skips release. Main does not contain the current checkout's full implementation. CI must pass and repository custody must be accepted before release. |
| 7. Worker | Validate/bundle source, configure approved routes/bindings/secrets, deploy and exercise failures | Cloudflare OAuth works; `xelra-edge` does not exist. Exact files origin, service secret, alert destination and binding approval are required. |
| 8. R2/private files | Inventory/import buckets, verify private access, test upload/download/revocation/replay and object recovery | `xelra-documents` and `xelra-backups` exist; both have public development URLs disabled and no custom domains. `xelra-screenshots`, `xelra-archives` and the state bucket are absent. The backup bucket has only the default incomplete-multipart abort rule. Real object transport/recovery and 20 MB runtime measurements remain pending. Physical iPhone tests require a device/operator. |
| 9. Backup/recovery | Configure encrypted dump/read-back, restore into disposable matching Supabase, test object recovery and retention | Scripts exist; live recovery is unproven. Director/recovery custodians, public recipients, protected recovery key, database connection and scoped R2 credentials must be supplied. Generating keys alone would not establish custody. |
| 10. Monitoring | Deploy both schedulers, configure measured capacities and test alert failure conditions | Recent GitHub backup/monitor/meter runs are skipped. Worker is absent. Capacities, secrets and authorised alert delivery must be configured before enablement. |
| 11. Entra/Graph/auth mail | Implement/configure the approved tenant app, OAuth and separate auth-mail delivery; verify retries and MFA | Tenant ID/admin access, consent, mailbox restriction and authorised test recipients are missing. Outlook/Teams connectors do not supply Entra or Exchange administration. No messages were sent. |
| 12. People/provisioning | Create authorised accounts and matching people/roles, test revocation and hosted role boundaries | Requires approved real identities, assignments, consent and sign-in method. Synthetic profiles must never be used as production accounts. |

## Tools and integrations

Already usable: PowerShell, Git, Node 24.13.0 (within repository engines), npm, Python 3.14.2, PostgreSQL 18 client, Supabase CLI 2.109.1 on Windows, Supabase MCP, GitHub CLI with the owner credential, Terraform 1.14.0, actionlint and Playwright Chromium.

Installed/verified for this task: Ubuntu WSL Docker 29.1.3, the checksum-verified Linux Supabase CLI 2.109.1, PostgreSQL client 18 in WSL, and Wrangler 4.169.0 via the npm tool cache. No dependency manifest or lockfile changed. The release workflow's pinned Wrangler version remains unchanged. The user briefly prohibited Docker, then explicitly withdrew that instruction; validation resumed after the withdrawal.

After validation, the disposable Supabase containers/volumes and their eight exact image references were removed. The newly installed Docker/containerd services were stopped and disabled. Disk trim recovered system-drive space to approximately 8.6 GB free. Tools remain installed for deliberate future use.

Wrangler's existing OAuth credential is stored in its normal user configuration and was used without printing token values. Supabase MCP access does not provide a reusable CLI token or database backup password. Cloudflare OAuth access does not replace separate bucket-scoped S3 credentials for Terraform, backups and recovery.

Plugin discovery found no Cloudflare or Netlify plugin. Microsoft collaboration plugins were available, but none established tenant administration; no unrelated connector was installed. Browser sign-in was observed, then desktop control was stopped by the user. No further browser actions were taken; Cloudflare CLI access was independently verified.

## Work performed

- Audited actual Supabase, GitHub and Cloudflare resources instead of treating the pasted checklist as current state.
- Reproduced the latest main CI failure from [run 45992470434](https://github.com/hamba16/XELRA-BD/actions/runs/45992470434). The profile-image test searched `pg_node_tree` internals for SQL text. It now uses `pg_get_expr` and checks authenticated role scope and enabled RLS.
- Extended the rollback-only Storage test with owner read/insert/update/delete, other-user read/update/delete denial, foreign-path insert denial, reassignment denial and anonymous read/insert denial.
- Added a PGlite regression that supplies the Storage columns omitted by the existing lightweight harness, applies the original migration and rejects a deliberately weakened policy. Earlier migrations are unchanged.
- Added the existing Chromium flow/accessibility suite to foundation CI. These are synthetic checks, with no live identity or provider data.
- Added `20261129072443_phase_zero_lint.sql`, generated by the CLI. Native lint exposed an implicitly typed empty UUID array and a read-only audit verifier with volatility inconsistent with its STABLE wrappers. The migration types the array explicitly and marks the read-only verifier STABLE; permission, upload-receipt and replay rules remain intact. A regression checks authorised verification, denied principals and tamper detection.

## Verification

Local logs are ignored artifacts under `.validation/phase-zero-*`. The credential-bearing local startup log is removed during cleanup; do not publish local runtime credentials.

- Baseline: app/lab typechecking, 48 root Node tests, 6 Python tests, 61 lab database tests and ancillary lab checks passed.
- Final `npm test`: 50 root Node tests, 6 Python tests, 61 lab database tests and ancillary lab checks passed after all changes.
- Production build passed: 167,494 bytes gzip against the 256,000-byte gate; development markers absent. The existing uncompressed chunk-size advisory remains.
- All 18 Chromium tests passed.
- Both Terraform roots passed format, backend-disabled locked-provider initialisation and validation. This is not a plan or apply.
- Actionlint and migration-history validation passed; all 14 existing migrations are unchanged and one later migration was added.
- Focused profile-image regression failed before the fix and passed afterwards.
- All five focused audit, private-file and profile-image tests passed after the new migration.
- All `supabase/tests` passed against real local Supabase PostgreSQL 17.6, including Storage policies. `supabase db lint --local --level warning --fail-on warning` passed with no schema errors. The hosted project is 17.12: this verifies the matching major version, not identical provider patch levels or hosted authentication.
- Native Storage's direct-delete protection initially rejected the rollback-only metadata fixture. The test now sets the Storage service's transaction-local delete flag solely for that fixture; RLS remains active, and every row and setting rolls back. This does not permit application code to delete Storage metadata directly.

## Required review and acceptance

No hosted schema, cloud resource, DNS record, repository setting, real identity or mailbox was changed. Release, mail and operations were not enabled. There was no commit, push or deployment in this batch.

Before the next production step, supply the existing secure locations for state/backup credentials and Netlify/Microsoft access, identify recovery custodians and deployment reviewers, and resolve the private-repository control entitlement. Prepare a saved plan that imports the existing Supabase project and two R2 buckets, then review its exact effects. The repository's `AGENTS.md` requires explicitly reviewed credentials and saved plans before Terraform applies and prohibits silent DNS changes.

GitHub documents that private-repository branch protections require a qualifying plan, while required environment reviewers on Free/Pro/Team are public-repository features. Confirm the actual account entitlement or agree the runbook's manual release custody before relying on YAML environment names. [Branch protections](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches), [environment protections](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments).

Hosted Supabase security advisors currently flag `public.rls_auto_enable()` as executable by anonymous and authenticated roles. This is provider-created state, not an XELRA migration; review the function and exposure during hosted hardening. [Anonymous execution advisory](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [authenticated execution advisory](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).

Phase Zero remains open until real hosted role/file tests, sign-in/MFA/mail, dual schedulers, encrypted restore, object recovery and host/DNS/TLS cutover evidence pass. Tool installation and local test success cannot replace those results.
