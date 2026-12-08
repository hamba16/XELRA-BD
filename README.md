# XELRA by Dreniak

XELRA is Dreniak's pre-production operations workspace: a static Vite/React SPA with Supabase/Postgres authorization and an authenticated Cloudflare Worker for private files.

Use Node 22–24 and install from the lockfile:

```powershell
npm ci --ignore-scripts
npm run dev
```

Open http://127.0.0.1:3000. Optional synthetic profiles require VITE_DEV_LOGIN=true and VITE_DEV_PROFILES in an ignored local development environment file. The visible development selector uses local samples and never signs into Supabase. Production builds exclude it.

For real access, follow `docs/SUPABASE_AUTH_SETUP.md`. Public browser configuration belongs in the documented environment variables; service keys and provider secrets never do. Database migrations and provider operations require their own reviewed acceptance.

```powershell
npm run typecheck
npm test
npm run build
npm run test:browser
npm run check:palette:strict
npm run infra:check
npm run design:omega
```

Install Chromium with `npx playwright install chromium` if needed. Database tests use disposable local shims; passing them does not certify hosted policies or private object delivery.

`apps/web/src/modules.ts` supplies the module registry. `apps/web/src/design/PageParts.tsx` supplies five page families. The single CSS entry imports five owned sheets and shared lab tokens. Backend boundaries remain in `apps/web/src/data.ts`, immutable migrations under supabase/migrations, and workers/edge.

Vercel is the sole frontend host, deployed from main. Cloudflare serves private files and operations support. Custom-domain/DNS work and operations schedules remain gated by the recorded decisions.

The complete authority is `files/XELRA_Blueprint.md`; the integrated edition is `XELRA_BLUEPRINT.md`. Implemented module boundaries are in `docs/IMPLEMENTATION.md`, local evidence in `docs/STATE.md`, and operational procedures in `infrastructure/RUNBOOK.md`.
