# XELRA Upscale V3 gates

**Current recheck: 2026-12-05.** Local code checks do not establish hosted acceptance. The current production source is remote `main` at `6f16b8c`; the working V3 branch is `8a75859` and remains diverged from `main`.

1. **G1 — Branch and production authority: PARTIAL.** Vercel is the selected sole frontend host and has a Ready production deployment from `main`. `upscale/v3`, `redesign/clear-structure`, and `ui-upscale` still require reviewed consolidation. The former Preview branch is absent remotely, but historic Vercel aliases remain.
2. **G2 — Reproducible install: PASS (recorded 4 Dec).** A clean detached main worktree passed `npm ci --ignore-scripts` using Node 24.13.0/npm 11.6.2.
3. **G3 — Type safety: PASS (5 Dec).** `npm run typecheck` passed for the app and lab.
4. **G4 — Production build and synthetic-code exclusion: PASS (5 Dec).** `npm run build` passed; 248,170 gzip JavaScript bytes against the 256,000-byte budget; the production bundle check reported development code absent. Vite emitted a large-chunk advisory.
5. **G5 — Node, Python, lab and migration tests: PASS locally (5 Dec).** `npm test` passed 59 root Node tests, 6 Python tests, 61 lab database tests and ancillary lab checks. This does not replace hosted acceptance.
6. **G6 — Full browser suite: FAIL (5 Dec).** 45 of 46 tests passed. The only failure is the Omega visual gate; all remaining workspace/browser flows passed.
7. **G7 — Omega orbit: FAIL.** Required total is 0. The 5 Dec run measured 8,627 across 264 renderings. This is a repeated rule-hit sum, not a count of unique defects and not a WCAG score.
8. **G8 — Palette and token authority: PARTIAL.** The app entry is singular through `style.css`, and shared tokens own brand and semantic values. Strict palette has not been rerun against the current V3 working tree.
9. **G9 — Responsive coverage: PARTIAL.** Existing automated 320px and 1440px cases ran; no complete 320/375/768/1280/1920, 200%/400% zoom, or physical-device sweep was performed.
10. **G10 — Accessibility and keyboard: PARTIAL.** Automated axe assertions exist, but the whole-app keyboard, screen-reader, text-resize, and WCAG 2.2 AA checks are incomplete.
11. **G11 — Interaction states and primary flows: OPEN.** Full browser baseline has the staff-action timeout; all loading, empty, error, success, and recovery flows have not been certified end to end.
12. **G12 — Data, roles, privacy and offline boundaries: PARTIAL/BLOCKED HOSTED.** Local tests and production build guards pass. Hosted Supabase is missing the repository's document-portal migration; the Vercel app therefore calls absent RPCs. Its `api.documents` view is also security-definer while `docs.files` has forced RLS. A local forward fix and allowed/denied regression pass; hosted migration and advisor recheck await a version-preserving CLI link. Physical offline recovery remains untested.
13. **G13 — Static release headers: BLOCKED.** `npm run infra:headers` requires real HTTPS `VITE_SUPABASE_URL` and `VITE_FILES_ORIGIN`; neither is configured in the clean worktree. No fake origin or secret was supplied.
14. **G14 — Production parity and release: NOT RUN for V3.** V3 is not merged to `main`; no V3 deployment, promotion, hosted acceptance, or domain/DNS change occurred. Domain setup is paused by the active decision.

## Historical Omega counter breakdown (4 Dec baseline)

The 10,018 sum is: glass outside allowlist 2,876; clear glass 1,706; modeled text contrast 2,866; small mobile targets 453; radius geometry 930; off-hue colors 80; hue excess 40; above-fold control density 169; box density 62; font-size diversity 836. Parse failures, nested glass, primary-action contrast, unnamed controls, and primary-button excess were zero. Several rules are heuristics (44px target, glass opacity, above-fold density); their hits still fail this zero-score gate but must not be reported as unique user defects. No counter was suppressed.

## WP0 architecture findings

- WP0 entry behavior imported design stylesheets directly and also imported `style.css`.
- Duplicate root theme values existed across `design/tokens.css`, `workspace-theme.css`, `glass.css`, and `xelra-glass.css`.
- WP1 now routes app CSS through one layered entry and removes duplicate web-theme and glass root declarations. Legacy `xelra-glass.css` remains presentation/component code and consumes aliases owned by the shared lab tokens.
- `main.tsx` retains its own `Empty` renderer while some workspaces wrap the shared `design/EmptyState`; prefer one reusable state contract where behavior matches.
- The 4 Dec baseline preceded the current V3 product-source changes. Use the 5 Dec recheck above for current local test evidence; update gates again after branch reconciliation.
