# XELRA Upscale V3 state

**Current snapshot: 2026-12-05.** Provider and GitHub facts below were checked through the connected project tools and local Git. This working tree is on `upscale/v3` at `8a75859` and now contains uncommitted local-only development and Vercel deployment-boundary changes.

- Remote `main` is `6f16b8c`; remote `upscale/v3` is `8a75859`. They diverged from `eb61c94`: V3 is 3 commits ahead and 4 behind main.
- `redesign/clear-structure` and `ui-upscale` also remain on GitHub with unique commits. They need review before retirement; no branch has been deleted or merged in this pass.
- The remote `preview/development-profiles` branch is absent. The old Vercel deployment aliases remain historical; the latest recorded provider configuration disabled Preview auto-deploys.
- Vercel is the sole frontend deployment by current user decision; custom-domain/DNS work is paused. Cloudflare remains for the authenticated Worker and private R2 only.
- The Vercel production deployment is from `main`. The Cloudflare Worker exists, but its production `wrangler.toml` changes in this working tree have not been deployed. No custom domain, DNS, migration, provider setting, or deployment was changed in this pass.
- The latest GitHub `main` CI run failed because its CSS-entry test expected `main.tsx` to import only `style.css`; the V3 branch passes that focused test locally. The main branch has not received these working-tree changes.
- Hosted Supabase has 17 migrations; `20261202090000_document_portal` is not applied, so the Vercel production code calls missing document-library RPCs. Hosted `api.documents` also lacks `security_invoker=true`. Local fixes/tests are prepared, but no hosted migration was made because the CLI is unlinked and the plugin migration call cannot specify the existing source version.

## Latest local verification (2026-12-05)

- `npm test`: 59 Node tests, 6 Python tests, 61 lab database tests and ancillary lab checks passed.
- `npm run typecheck`, `npm run infra:check`, `npm run build`, the focused Vercel boundary test, the Worker file test, and the CSS-entry regression passed.
- Production build: 248,170 gzip JavaScript bytes against the 256,000-byte limit; development markers absent. Vite still reports a large-chunk advisory.
- Browser suite: 45 passed, 1 failed. The Omega visual gate measured 8,627 across 264 renderings; this is a repeated heuristic rule-hit sum, not a WCAG score or unique defect count.

## Historical WP0 baseline (2026-12-04)
## WP0 baseline

- Clean detached worktree `E:\XELRA-WP0-MAIN` tested refreshed `main` at `eb61c94` with Node `v24.13.0` and npm `11.6.2`.
- `npm ci --ignore-scripts`, `npm run typecheck`, `npm run build`, `npm test`, `npm run infra:check`, and `npm run check:palette` passed.
- Build reports 135,808 gzip bytes of production JavaScript against the 256,000-byte budget; its check confirms development switcher code is absent.
- Full browser suite: 45 passed, 2 failed. Failures are the 10,018 Omega assertion and a staff-only “Request leave” test timeout.
- Strict palette check fails on 47 colour literals outside `apps/web/src/design`. Static release headers were not generated because real Supabase and file-service HTTPS origins are not configured in the clean worktree.
- Source imports `packages/lab/src/ui/tokens.css` both directly from `main.tsx` and through `style.css`; additional `:root` authorities exist in design CSS. The prior single-token-source PASS claim was incorrect.
- The refreshed main Omega score is 10,018 across 264 renderings; it is a repeated element-hit sum, not a count of unique defects. See `GATES.md`.

The baseline measurements below predate the live branch updates above. Keep this state file at or below 60 lines.
WP0 is complete. Begin WP1 on this branch only after reviewing the corrected gate ledger. Keep `STATE.md` at or below 60 lines.
