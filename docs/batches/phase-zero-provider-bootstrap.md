# Phase Zero provider bootstrap — 30 November 2026

This continues the [29 November scope assessment](phase-zero-autonomy.md). The owner authorised continuing through the signed-in provider accounts. It records actual remote changes separately from plans and remaining acceptance.

## Applied and verified

- Created private R2 bucket `xelra-terraform-state` in the approved Cloudflare account. Public managed-domain access is disabled. Existing document and backup buckets were preserved.
- Created separate `xelra-production-state` and `xelra-github-state` account credentials. Each has Object Read & Write on **only** the state bucket and expires on 30 December 2026. Values were captured directly into Windows-user-encrypted files outside the repository; no secret values were printed. Rotate before expiry.
- Proved R2 conditional state locking with two actual Terraform consoles: the second received HTTP 412 / `Error acquiring the state lock`; after the first released, a third acquired successfully. No locking bypass was used.
- Initialised distinct remote state keys `xelra/production.tfstate` and `xelra/github.tfstate`. Saved encrypted local state snapshots. These copies are not proof of separately held offline recovery custody.
- Connected Netlify CLI through the owner's browser session and verified the existing `xelra` site (`6f79d2ad-aa9d-4e71-af18-518bf8d437fc`, team `hamba16`). No duplicate site was created. Netlify CLI reported its credential storage as `config`; it was consumed programmatically without printing the token.
- Created a seven-day, XELRA-scoped read-only Supabase management token, protected with Windows user encryption. Verified the approved project and its current Auth/PostgREST settings. This token cannot apply production settings or migrations.
- Imported the existing repository, Actions permissions and vulnerability-alert configuration into GitHub Terraform state. Applied the saved, reviewed GitHub plan: **2 additions, 3 in-place updates, no destruction**.
- Verified remotely that `hamba16/XELRA-BD` is private, `APP_RELEASE_ENABLED=false`, `INFRA_OPERATIONS_ENABLED=false`, Actions are restricted to the configured providers, and squash merges are the only enabled merge method. Vulnerability alerts are enabled. The existing repository description, homepage, wiki and project settings were preserved.
- A read-back plan after that apply showed no changes. The subsequently added branch-protection rule remains pending for the entitlement reason below.

## Application plan prepared, not applied

Imported the existing Supabase settings, document/backup buckets and Netlify build/domain settings. The saved application plan proposes **11 additions, 3 in-place updates, no destruction**. It does not create a Supabase project or rotate its database password.

The plan covers the Pages project/custom-domain registration, missing screenshot/archive buckets, private bucket settings, document CORS, disabled backup-retention rules, Netlify fallback settings and Supabase configuration. Its Supabase changes include exposing only `api`, limiting responses to 50 rows, disabling signup, using 15-minute JWTs and setting the production callback origin. Current hosted settings still expose `public,graphql_public`, allow signup and use a one-hour JWT with a localhost site URL.

No application plan was applied, no application or Worker was deployed, no hosted migration was applied, and no DNS or mail record changed. The read-only management token, controlled migration path and remaining production acceptance must be resolved before applying the dependent configuration. Existing browser access does not recover a database password or establish tenant consent/key custody.

Saved plans and execution records are ignored local artifacts:

- `.validation/github-phase-zero.tfplan`, `github-phase-zero-plan.txt`, `github-phase-zero-apply.txt`
- `.validation/github-protection.tfplan`, `github-protection-plan.txt`, `github-protection-apply.txt`
- `.validation/application-phase-zero.tfplan`, `application-phase-zero-plan.txt`
- `.validation/state-lock-contention.log`

Treat plans and state as sensitive. Re-plan after any source, provider or remote change; do not blindly reuse a saved plan from this record. Credential files and encrypted state snapshots are in `C:\Users\PROBOOK\.config\xelra`, outside tracked source. Runtime helpers/backend configuration are under ignored `.tools/`.

## Code changes and checks

- Added existing-project mode to the Supabase Terraform configuration. It manages the approved project's settings without requiring an invented database password or changing the existing password. The default new-project path still requires a password and retains deletion protection; a moved block preserves the previous resource address.
- Added three mock-provider regression cases: existing-project mode creates no project, missing new-project passwords are rejected, and intentional new-project creation still works. All three pass; CI now runs them.
- Corrected the Netlify provider's environment-variable name to `NETLIFY_API_TOKEN`. Bootstrap/release scripts still use `NETLIFY_TOKEN`.
- Made R2 managed-domain instance keys static so importing existing resources does not require an intermediate apply. The pinned provider cannot import managed-domain resources; the planned setting uses its existing bucket and disables public access.
- Preserved owner-managed GitHub metadata during resource adoption.
- Prepared a personal-account-compatible `github_branch_protection` rule requiring `static` and `database`, an up-to-date branch, resolved conversations, stale-review dismissal, one approval and approval by someone other than the last pusher, including administrators.
- Both Terraform configurations validate; all three Terraform regression tests, actionlint and infrastructure checks pass. Earlier application/unit/native-Supabase/browser results remain in the linked assessment. No application source changed in this continuation.

The owner made commits `a2d5cb3` and `8730fe5` while this work was running. They were preserved. This continuation did not create commits, push, merge or change the default branch. Uncommitted infrastructure/documentation changes remain reviewable in the workspace.

## Remaining gates

1. **GitHub entitlement:** applying main protection failed with `Upgrade to GitHub Pro or make this repository public to enable this feature.` The private repository remains private. No subscription was purchased and no gate was weakened to make the apply pass. The first v3 protection resource was also unsuitable for a personal account; the final source uses the supported GraphQL resource. Confirm deployment-reviewer support separately; GitHub Pro alone does not establish private environment reviewer support. [Branch protection availability](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches), [environment protection availability](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments).
2. **Hosted migration and deployment:** establish the approved database connection/migration path and narrowly scoped write credentials, run the linked migration dry-run, review it, then apply in database → Worker → frontend order. Never reset the hosted database or substitute synthetic identities for real accounts. The read-only Supabase token created here is for inspection/planning.
3. **Microsoft tenant and real principals:** tenant-owner consent, the restricted mailbox, Auth email delivery, MFA, deployment reviewers and authorised people/roles remain unresolved. No external messages were sent.
4. **Recovery custody:** identify the Director and recovery custodians, establish their keys, then prove encrypted database restore and independent object recovery. Locally encrypted Terraform state is not a production backup/restore certificate.
5. **Hosted acceptance:** DNS/TLS, approved cutover/rollback, dual schedulers, allowed/denied file and role tests, notification retry and physical-device acceptance remain outstanding. Keep release/operations/mail gates disabled until their prerequisites pass.

Phase Zero is not complete. The remaining failures are recorded directly rather than converted into passing local checks.
