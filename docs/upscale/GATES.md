# Upscale v2 gates

Initial WP0 baseline was on `ui-upscale` at `957de82`. PASS means the stated check ran successfully; incomplete gates remain open.

- [x] G1: `npm run build` PASS, including TypeScript checking and production build. Production JavaScript is 248103 bytes gzip of the 256000-byte budget. The main chunk remains above Vite's 500 kB warning threshold.
- [x] G2: `npm test` PASS: 56 Node tests, 6 Python tests, and all lab tests. `npx playwright test --grep-invert "Omega orbit and layout evidence"` PASS (46/46). The full browser run is not green because the Omega gate fails; see below. `python tests/run-database.py` could not run because `TEST_DATABASE_URL` is unset and the runner requires a disposable loopback database. PGlite migration tests passed in `npm test`.
- [ ] G3: demo-content search FAIL at baseline. Synthetic preview records and sample labels exist under `apps/web/src/dev` and related gated preview copy.
- [x] G4: one token source PASS at WP0. The app imports `packages/lab/src/ui/tokens.css` once into the `tokens` layer; no duplicate app `:root` token layer exists. App token references resolve, except runtime pointer coordinates `--lx` and `--ly`.
- [ ] G5: integration changes include frontend data and module files; do not treat WP0's protected-path baseline as evidence that these files are unchanged.
- [x] G6: the empty-authorised-snapshot route sweep and role-gated Administration check PASS at 360px with no page or console errors.
- [x] G7: browser reflow tests PASS at 360px, 768px and 1440px across the route list, with no horizontal overflow.
- [x] G8: targeted keyboard operation and focus checks PASS, including focus after authentication and command-palette navigation. A complete keyboard audit remains outstanding.
- [ ] G9: full contrast/touch-target gate incomplete. Disabled-label contrast passes in both themes; a complete contrast and 44 px target audit has not been performed.
- [x] G10: targeted reduced-motion, forced-colors, and solid-glass browser checks PASS. This is not a full reduced-transparency audit.
- [ ] G11: no em dash in changed UI copy NOT RUN. Existing source includes em dash copy.
- [ ] G12: merge conflicts are resolved in the working tree, but the merge has not yet been committed or pushed.

## Latest browser evidence

- 46/46 browser tests excluding the Omega orbit test PASS.
- Full Omega orbit fails its zero-score assertion: total 10018 across 264 renderings. This is not certification; detailed report output from the run was discarded rather than committed.

## WP0 evidence

- `git status --short`: clean before creating this file.
- `git diff --stat main..preview/development-profiles`: 176 paths differ, 281 insertions and 4002 deletions from preview to main.
- Unique commits: main has `81e8529`, `00b66a7`, `f121625` not on preview; preview has no unique commits.
- Remote `main` and `ui-upscale` tips were fetched and match their local branches.
- CSS line counts: `apps/web/src/style.css` 2410; `packages/lab/src/ui/tokens.css` 165.
- CSS imports: only `apps/web/src/main.tsx` imports `./style.css`.
- Fixture keyword search: matches 11 files including gated preview data, UI placeholder labels, tests, and simulations. Inspect each hit before cleanup.
- Baseline `npm run typecheck`: PASS. Baseline `npm run build`: PASS. Build output was captured to a temp log; no log is retained in the repository.
