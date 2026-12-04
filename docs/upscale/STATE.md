# XELRA Upscale V3 state

As of 2026-12-04. `XELRA/main` at `eb61c94` is the production source of truth.

- Local `main` is fast-forwarded to `XELRA/main` at `eb61c94`.
- Active branch: local `upscale/v3`, created from `eb61c94`; no upstream is configured and no remote V3 branch exists.
- `upscale/v2` is synchronized with `XELRA/upscale/v2` at `b3f6ed4`; it has 11 unique commits while main has one unique commit. Do not merge V2 into production as part of V3.
- `ui-upscale` is synchronized at `957de82`; local tag `archive/ui-upscale` preserves that tip.
- Local `preview/development-profiles` remains at `81e8529`; its remote branch is gone. Preserve it locally; do not recreate or push that remote branch.
- The release workflow only accepts a release commit reachable from `origin/main` and publishes Cloudflare Pages on branch `main`. `vercel.json` defines the static build, but Vercel dashboard production-branch settings were not independently verified.
- No product code has been changed in V3. No deployment, hosted migration, DNS update, or push was performed.

## WP0 baseline

- Clean detached worktree `E:\XELRA-WP0-MAIN` tested refreshed `main` at `eb61c94` with Node `v24.13.0` and npm `11.6.2`.
- `npm ci --ignore-scripts`, `npm run typecheck`, `npm run build`, `npm test`, `npm run infra:check`, and `npm run check:palette` passed.
- Build reports 135,808 gzip bytes of production JavaScript against the 256,000-byte budget; its check confirms development switcher code is absent.
- Full browser suite: 45 passed, 2 failed. Failures are the 10,018 Omega assertion and a staff-only “Request leave” test timeout.
- Strict palette check fails on 47 colour literals outside `apps/web/src/design`. Static release headers were not generated because real Supabase and file-service HTTPS origins are not configured in the clean worktree.
- Source imports `packages/lab/src/ui/tokens.css` both directly from `main.tsx` and through `style.css`; additional `:root` authorities exist in design CSS. The prior single-token-source PASS claim was incorrect.
- The refreshed main Omega score is 10,018 across 264 renderings; it is a repeated element-hit sum, not a count of unique defects. See `GATES.md`.

WP0 is complete. Begin WP1 on this branch only after reviewing the corrected gate ledger. Keep `STATE.md` at or below 60 lines.
