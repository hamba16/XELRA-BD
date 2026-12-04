# XELRA Upscale V3 gates

Baseline is refreshed `XELRA/main` / local `upscale/v3` at `eb61c94` (2026-12-04). PASS means the named check ran successfully on that baseline. PARTIAL and BLOCKED are not passes. These are local checks, not production certification.

1. **G1 — Branch and production authority: PASS.** Local `main` matches `XELRA/main`; release workflow verifies ancestry from `origin/main` and deploys Cloudflare Pages on `main`. Vercel dashboard branch configuration remains unverified.
2. **G2 — Reproducible install: PASS.** `npm ci --ignore-scripts` passed in a clean detached main worktree using Node 24.13.0/npm 11.6.2.
3. **G3 — Type safety: PASS.** `npm run typecheck` passed for the app and lab.
4. **G4 — Production build and synthetic-code exclusion: PASS.** `npm run build` passed; 135,808 gzip bytes of JavaScript against the 256,000-byte budget; app-build-check reported development code absent.
5. **G5 — Node, Python, lab and migration tests: PARTIAL/ENVIRONMENT-SENSITIVE.** Initial clean WP0 run passed 56 Node tests, 6 Python tests, and 61/61 lab database tests. A focused repeat run in both untouched WP0 and the edited V3 worktree now reports 5 pass / 4 fail across `approval-lifecycle.test.mjs` and `enhanced-spine.test.mjs`; the failures concern notification claims and orphan counts and reproduce unchanged on the clean worktree, so they are not CSS regressions.
6. **G6 — Full browser suite: FAIL.** 45 passed, 2 failed. `brand-system.spec.ts` timed out waiting for “Request leave” after selecting lenses; the fixture is not established as a staff principal. Omega is separately tracked in G7.
7. **G7 — Omega orbit: FAIL.** Required total is 0. WP0 measured 10,018 across 264 renderings; WP1 entry-point and token consolidation measured 10,004, then 8,834 after removing web-token and glass aliases. Counts are repeated DOM-element hits across renderings, not unique defects and not a WCAG score.
8. **G8 — Palette and token authority: PASS ENTRY / PARTIAL CONSTRAINT.** Normal palette check passes. The app entry is now singular through `style.css`, shared tokens own brand and semantic values, and legacy web token/glass sheets no longer declare competing root themes. Strict palette remains to be rerun after final component cleanup; 47 literals outside the design directory was the WP0 baseline.
9. **G9 — Responsive coverage: PARTIAL.** Existing automated 320px and 1440px cases ran; no complete 320/375/768/1280/1920, 200%/400% zoom, or physical-device sweep was performed.
10. **G10 — Accessibility and keyboard: PARTIAL.** Automated axe assertions exist, but the whole-app keyboard, screen-reader, text-resize, and WCAG 2.2 AA checks are incomplete.
11. **G11 — Interaction states and primary flows: OPEN.** Full browser baseline has the staff-action timeout; all loading, empty, error, success, and recovery flows have not been certified end to end.
12. **G12 — Data, roles, privacy and offline boundaries: PARTIAL.** Local tests and production build guards pass. Hosted Auth0/Supabase/R2 authorization and physical offline recovery were not tested.
13. **G13 — Static release headers: BLOCKED.** `npm run infra:headers` requires real HTTPS `VITE_SUPABASE_URL` and `VITE_FILES_ORIGIN`; neither is configured in the clean worktree. No fake origin or secret was supplied.
14. **G14 — Production parity and release: NOT RUN.** No V3/preview remote branch, deployment, promotion, or hosted acceptance is authorized before all required gates pass.

## Omega counter breakdown

The 10,018 sum is: glass outside allowlist 2,876; clear glass 1,706; modeled text contrast 2,866; small mobile targets 453; radius geometry 930; off-hue colors 80; hue excess 40; above-fold control density 169; box density 62; font-size diversity 836. Parse failures, nested glass, primary-action contrast, unnamed controls, and primary-button excess were zero. Several rules are heuristics (44px target, glass opacity, above-fold density); their hits still fail this zero-score gate but must not be reported as unique user defects. No counter was suppressed.

## WP0 architecture findings

- WP0 entry behavior imported design stylesheets directly and also imported `style.css`.
- Duplicate root theme values existed across `design/tokens.css`, `workspace-theme.css`, `glass.css`, and `xelra-glass.css`.
- WP1 now routes app CSS through one layered entry and removes duplicate web-theme and glass root declarations. Legacy `xelra-glass.css` remains presentation/component code and consumes aliases owned by the shared lab tokens.
- `main.tsx` retains its own `Empty` renderer while some workspaces wrap the shared `design/EmptyState`; prefer one reusable state contract where behavior matches.
- No product source changes have been made on V3. Update each gate only with new, recorded evidence.
