# Auth0 and dual-host cutover

XELRA now uses the official Auth0 React SDK for login, callback handling, token renewal and logout. The browser keeps tokens in memory. Supabase remains responsible for verifying the token and enforcing all database permissions. The Auth0 ID token is passed through the Supabase `accessToken` callback, following [Supabase's Auth0 integration](https://supabase.com/docs/guides/auth/third-party/auth0).

## Shared configuration

| Service | Target |
| --- | --- |
| Auth0 tenant | `dev-ayazbvz5d6mrp4w1.uk.auth0.com` |
| Public SPA client ID | `BEfl4AuN0qL34j0k1KYeGQW3g9boJUPF` |
| Primary application | `https://xelra-eight.vercel.app/` |
| Second application host | `https://xelra.netlify.app/` |
| Private file Worker | `https://xelra-edge.xelra-hamba.workers.dev` |
| Supabase project | `rbtuoavhxyflxzdexhke` |

Both hosts use the same source. `main` is the production branch; `preview/development-profiles` carries the same application with synthetic profiles enabled only in Preview. Preview has no production Auth0 or Supabase fallback. The production bundle check rejects synthetic profile markers.

Auth0 Allowed Callback URLs and Allowed Logout URLs include both application URLs above and `http://127.0.0.1:3000/`. Allowed Web Origins use these origins without the trailing slash. Local Vite uses port 3000 with `--strictPort`; turn off the local synthetic switcher before testing real authentication.

The deployed Login / Post Login Action is versioned in `infrastructure/auth0/post-login.cjs`. It adds the literal `role: authenticated` ID-token claim only for this SPA client. This claim grants the database connection role; it does not grant business permissions or create an XELRA person.

## Identity and access

`rbac.external_identities` maps the verified token's exact issuer, audience and subject to an existing UUID in `org.people`. Only database administrators can write this mapping. Never infer identity from an email address in the browser, user-editable metadata or a chosen UUID.

The forward migration rebinds XELRA functions, policies, views and defaults to `rbac.actor_id()` while preserving existing record UUIDs, audit history, grants and security modes. Native Supabase UUID sessions remain compatible during cutover. Retiring native providers and sessions is a separate provider configuration step.

Before provisioning a person, verify their Auth0 subject and assign only the authorised role. IT administration remains separate from business-data access. Profile-scoped uploads and queued reports check the exact captured token against the server profile before submitting bytes.

## Legal Consultant profile design

This is a proposed access boundary, not a provisioned account or active role. The blueprint's current legal-review needs are specific: privacy notices and contract terms, data-location and transfer safeguards, and the breach-response runbook. Access should be read-only and limited to explicitly assigned review items, with comments or sign-off recorded through a dedicated workflow.

Do not grant `documents.read` for the Corporate division as a substitute: that permission is division-wide, not legal-matter scoped. The current schema has no legal-review matter binding or Legal Consultant role, and the application has no legal review workflow. Until those exist and have allow/deny tests, grant no business permissions. In particular, do not use the Auditor, Central Director, Staff, or IT Administrator role as a proxy; do not grant access to payroll, bank details, HR/disciplinary records, unrelated documents, role grants, or operations.

Before provisioning, the business owner must classify the engagement (employee or external adviser) and approve the named review scope. Implement and test a dedicated legal-review permission against explicitly assigned records first. Then an authorised administrator can create the person record, assign the reviewed role/scope, and bind the exact verified Auth0 issuer, audience, and subject. None of those real-person records belong in migrations, fixtures, or the Preview profile roster.

## Release configuration

Production builds require `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID` and `VITE_FILES_ORIGIN`. Never put a client secret or service key in Vite variables. Supabase must expose only the `api` schema and trust the configured Auth0 issuer through Third-Party Auth.

Vercel uses `vercel.json`; Netlify accepts the prebuilt `out` artifact with generated `_headers` and `_redirects`. Unknown routes retain a real 404. The two approved origins are accepted by the file Worker; other browser origins are rejected. Worker secrets are stored only through Cloudflare's secrets API.

Deploy file delivery with `workers/edge/wrangler.production.toml`. Operations cron and Graph mail remain disabled until their alert, mailbox and backup acceptance prerequisites are configured. A live application does not establish backup/restore or payroll acceptance.

## Verification

Run `npm run typecheck`, `npm test`, `npm run build`, `npm run test:browser` and `npm run infra:check`. `python tests/native-workflows.py` tests actual migrations on disposable native PostgreSQL; it does not replace Supabase-local lint or live signed-in acceptance. Check callback, logout, profile permission boundaries, current-role revocation, private files and unknown-path 404s on both hosts after release.
