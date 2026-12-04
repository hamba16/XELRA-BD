# Upscale v2 gates

Initial WP0 baseline on `ui-upscale` at `957de82`. PASS means executed successfully. NOT RUN means no claim has been made.

- [x] G1: `npm run typecheck` and `npm run build` PASS after WP5. Build has a main-chunk warning above 500 kB; gzip is 243289 bytes of the 256000-byte budget.
- [x] G2: `npm test` PASS after WP1; focused shared-state and dashboard regressions PASS; full `ui-upscale.spec.ts` PASS (15/15).
- [ ] G3: demo-content search FAIL at baseline. Synthetic preview records and sample labels exist under `apps/web/src/dev` and related gated preview copy.
- [x] G4: one token source PASS. The app imports `packages/lab/src/ui/tokens.css` once into the `tokens` layer; no duplicate app `:root` token layer exists. App token references resolve, except runtime pointer coordinates `--lx` and `--ly`.
- [x] G5: protected auth/data/file/queue/preference files unchanged at WP0 baseline.
- [x] G6: empty authorised snapshot traverses every listed route plus role-gated admin at 360px with no page or console errors.
- [x] G7: `ui-upscale.spec.ts` reports no horizontal overflow at 360px, 768px or 1440px across the route list.
- [ ] G8: keyboard operation and visible focus NOT RUN.
- [ ] G9: WCAG AA contrast and 44 px touch targets NOT RUN.
- [ ] G10: reduced motion and reduced transparency NOT RUN.
- [ ] G11: no em dash in changed UI copy NOT RUN. Existing source includes em dash copy.
- [ ] G12: main/preview parity NOT PASS. Main is 3 commits ahead of preview and the branches have substantial source drift.

## WP0 evidence

- `git status --short`: clean before creating this file.
- `git diff --stat main..preview/development-profiles`: 176 paths differ, 281 insertions and 4002 deletions from preview to main.
- Unique commits: main has `81e8529`, `00b66a7`, `f121625` not on preview; preview has no unique commits.
- `main..ui-upscale`: four UI branch commits; `ui-upscale..main`: one main commit.
- CSS line counts: `apps/web/src/style.css` 2410; `packages/lab/src/ui/tokens.css` 165.
- CSS imports: only `apps/web/src/main.tsx` imports `./style.css`.
- Fixture keyword search: matches 11 files including gated preview data, UI placeholder labels, tests, and simulations. Inspect each hit before cleanup.
- Baseline `npm run typecheck`: PASS. Baseline `npm run build`: PASS. Build output was captured to a temp log; no log is retained in the repository.
