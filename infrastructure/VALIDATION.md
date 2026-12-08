# Infrastructure validation boundaries

Current command results belong in `docs/STATE.md`. Local tests do not establish hosted policy, provider entitlement, deployment, backup or recovery acceptance.

```powershell
npm run typecheck
npm test
npm run build
npm run infra:check
python tests/run-database.py
supabase db lint --local --level warning --fail-on warning
terraform -chdir=infrastructure/terraform fmt -check
terraform -chdir=infrastructure/terraform init -backend=false -input=false -lockfile=readonly
terraform -chdir=infrastructure/terraform validate
terraform -chdir=infrastructure/github fmt -check
terraform -chdir=infrastructure/github init -backend=false -input=false -lockfile=readonly
terraform -chdir=infrastructure/github validate
```

The Supabase lint command requires an available local Docker/Supabase stack. It is not a hosted health check. Migration-list parity is read-only evidence of version agreement; it does not verify advisor findings or view security flags.

Source checksums remain in docs/source. Actual migration tests run immutable SQL against disposable PGlite/Postgres shims, including allowed and denied principals, audit integrity and terminal-state guards. The lab adds synthetic queue, reconciliation and policy experiments.

Static release tests verify headers, manifests, unknown-route behaviour and production development-marker exclusions without deploying. Vercel is the sole frontend host. Worker/R2 checks cover method, origin, JWT, object-key and RPC authorization boundaries; hosted byte delivery still requires separate acceptance.

Infrastructure plans/applies, production releases, mail delivery, backups, restore drills and DNS changes require their documented gates. Keep operations schedules disabled until alert delivery and verified backup evidence are accepted. Physical-device and WebKit evidence is separate from Chromium results.
