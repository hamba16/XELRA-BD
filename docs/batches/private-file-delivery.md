# Private file delivery and document workspace

Completed locally on 29 November 2026. Blueprint references: 3.2, 6.2, 6.7, 6.15 and 9.9. This is a bounded implementation batch, not completion of a blueprint phase or permission to deploy.

## Delivered behaviour

- Document files can be uploaded from the document centre to the authenticated Worker. The browser retains the pending file and reservation in profile-scoped storage until attachment is confirmed. A failed request can be retried after navigation or reopening the browser.
- A database reservation binds the upload ID, owner, document/report, name, MIME type, exact byte count and SHA-256. The server creates the private object key. The old attachment RPC cannot attach a guessed key.
- The Worker authorises with the caller's token, enforces exact origin, method, metadata, size and file signatures, writes without overwriting an existing key, reads back and hashes the stored bytes, then rechecks the caller's access. Only the Worker service credential can attest successful storage verification. That credential never decides who may read a document or project.
- Attachment commit checks the current draft and expected previous upload under a row lock. Competing replacements cannot silently overwrite each other. Replays return the original success without duplicating attachment audit events.
- Submission and release require a verified storage receipt. Existing four-eyes review and revision rules remain: the old released revision stays available until its replacement is released. Historical released files remain readable under their existing permissions; their presence is not retroactively labelled verified.
- Document acknowledgement audit events now include the exact document number, revision and file hash with the typed name. Existing audit events are unchanged.
- Field photos use the same private transport. At most six compressed JPEGs, each at most 450 KB, are bound to one report, project and owner. A report cannot be confirmed with another report's photo, unverified bytes, changed attachment metadata or duplicate photo IDs. The local queue is cleared only after report confirmation.
- Synced field reports have a paginated history and authenticated photo download. Owners see their reports; Directors receive division-scoped field-read permission. Client, unrelated contractor and IT profiles cannot read these photos or reports.
- Document search, status/division filters and 50-row pagination run against RLS-protected database rows. Saved filters are profile/lens scoped. The create form autosaves, and J/K/Enter navigate document details. Reviewers can download drafts for review as well as released documents.
- File details show the verified name, size and checksum. Unknown or supported binary formats remain download-only; nothing is executed or rendered on the server.
- The Worker TOML now parses correctly: duplicate variable sections, misplaced route configuration and placeholder deployment values were removed. Infrastructure checks now parse this configuration so those defects cannot silently recur.
- Two pre-existing browser regressions were corrected narrowly: the sidebar name/role text hierarchy and the form's minimum-width behaviour at enlarged text sizes.

## Source boundaries

`20261128134020_private_file_delivery.sql` is the only new migration. All 13 pre-existing migration files remain byte-equivalent after newline normalisation. The CLI generated the migration name; existing migrations and original blueprint inputs were not edited.

`docs.uploads` has forced RLS and no direct application table access. Exposed `api` wrappers remain invoker functions. The private schema contains the checked operations. `api.verify_file_upload` is service-only, while reservation, attachment commit and download permission checks use the current caller. Old internal submit/release functions retained for composition are no longer callable by application roles.

The synthetic walkthrough continues to use local files and in-memory records. It never calls the upload Worker or signs in to Supabase. Its browser tests do not establish real authentication or hosted RLS enforcement.

## Verification

Final local results: **48/48 root Node tests, 6/6 Python tests, 61/61 lab database tests, all ancillary lab checks, and 18/18 Chromium tests passed.** App/lab typechecks, native database policies, production build, infrastructure validation and migration-history checks passed. Total production JavaScript is 167,494 bytes gzip against the 256,000-byte gate; the initial bundle is approximately 145 KB gzip. Vite emits its advisory about the uncompressed entry chunk exceeding 500 KB; the configured gzip budget passes.

The live transport checks that the signed-in identity matches the profile that owns the saved file/queue before making a reservation, and pins the caller token to each upload/commit/report request. A session switch cannot submit one profile's locally saved report under another profile.

| Boundary | Evidence |
| --- | --- |
| Database policies and lifecycle | Actual migrations on PGlite; owner and Director allows; peer, division, client, contractor, IT, anonymous, suspended and service-only denials; stale attachment, forged receipt, six-photo cap, immutable replay and audit checks |
| Worker | Origin/method/token/key/type/size/signature/hash failures; corrupt read-back, revoked caller, failed receipt and retry without overwrite |
| Client → Worker → database | `tests/file-worker.test.mjs` composes the actual client transport, Worker and migrations with an in-memory R2 substitute; document and field uploads/downloads and lost-response retries pass |
| Browser | Document draft/filter persistence, keyboard detail access, 320 px axe checks, upload failure/remount/retry, photo compression/offline queue/sync/download, plus the broader workspace suite |
| Native database | `python tests/native-workflows.py` invokes `tests/run-database.py --migrate` on a fresh loopback PostgreSQL cluster; all migrations and `supabase/tests` pass, including the new receipt/denial test; cluster stopped afterwards |
| Build and source | Strict app/lab typechecks, production bundle budget and development-marker scan, forward-only migration check, Worker syntax and infrastructure checks |

The native executable available on this machine is PostgreSQL 18. The intended Supabase target remains PostgreSQL 17, so this is additional local evidence, not a version-matched hosted acceptance test. `supabase db lint --local --level warning --fail-on warning` could not connect to a running local Supabase stack. It remains outstanding.

## Deployment order and remaining acceptance

1. Review and apply the forward migration to disposable Supabase first; run its native lint and policy suite. Review earlier draft/in-review files: they require verified re-upload before submission/release. An in-review legacy file must be returned for changes before uploading.
2. Configure the private Worker with the intended DOCS/BACKUPS bindings, exact APP_ORIGIN, SUPABASE_URL and public key. Supply SUPABASE_SECRET_KEY through protected Worker secret configuration. Keep MAIL_ENABLED and release/operations gates unchanged. Add only reviewed top-level custom-domain routes.
3. Deploy the compatible Worker, then the frontend with VITE_FILES_ORIGIN set to that HTTPS origin. The new frontend expects the migration's RPCs; the new Worker expects file_descriptor and file_upload_target. Do not deploy these independently of their dependencies.
4. Exercise hosted allowed/denied upload/download, revoked access during upload, stale replacement, four-eyes release, field retry and storage read-back. Measure Worker CPU/memory at the 20 MB cap and verify origin/CSP/CORS. This session did not perform those actions.
5. Verify object recovery separately. Database backups contain reservations/metadata, not the object bytes. Interrupted uploads can leave immutable unreferenced objects; automatic garbage collection is deliberately absent. Inventory them through an authorised recovery/retention process before deletion, preserving referenced and historical objects.

Pending uploads expire after 24 hours; a caller who still has access can renew the same pending reservation by retrying. File bytes remain local until confirmed. Physical iPhone eviction/cold-start authentication, malware scanning, helpdesk screenshot deletion, legacy file ingestion and SharePoint filing remain outside this batch.

Implementation references checked: [Supabase database functions](https://supabase.com/docs/guides/database/functions), [Supabase changelog](https://supabase.com/changelog.md), and [Cloudflare R2 Worker API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/). Provider behaviour still requires the hosted acceptance above.
