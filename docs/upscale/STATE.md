# Upscale v2 state

- Package: WP5 complete, WP6 next.
- Active branch: `upscale/v2`, cut from `ui-upscale` at `957de82`.
- Fetched `XELRA`: local `main` (`81e8529`) and `ui-upscale` (`957de82`) match their published tips. The remote `preview/development-profiles` branch is deleted; its local ref was fast-forwarded from `14a409d` to `81e8529`.
- Merge of `XELRA/main` (`81e8529`) into `upscale/v2` is in progress. Conflicts in `main.tsx`, `DocumentWorkspace.tsx`, the deleted/modified `workspace-theme.css`, and browser tests have been resolved. The merge is not yet committed or pushed.
- Visual direction: `docs/DESIGN_SYSTEM.md` describes the superseded Working Ledger direction. WP1 token changes are provisional and have not been checked against the Instrument Grade brief referenced by `docs/upscale/PROGRESS.md`; do not extend them as design authority.
- Latest checks: `npm run build` PASS; production JavaScript is 248103 bytes gzip of the 256000-byte budget, with a main-chunk warning above 500 kB. `npm test` PASS (56 Node, 6 Python, and all lab tests). All 46 non-Omega browser tests PASS.
- Full Omega orbit is still failing: score total 10018 across 264 renderings. It is not certified. `python tests/run-database.py` was blocked because `TEST_DATABASE_URL` was unset; the runner accepts only a disposable loopback database. PGlite migration tests passed as part of `npm test`.
- One active token source is imported by `apps/web/src/style.css`; app CSS variable audit found no undefined design tokens.
- WP2 removed the unrelated default inbox action from shared empty states. Explicit screen-specific actions remain supported; focused state browser test and typecheck PASS.
- WP3 marks the mobile Projects route as current for project users; focused 360px browser test and typecheck PASS. Authentication, route and permission logic remain unchanged.
- WP4 adds a division distribution calculated from authorised projects in the current lens. Populated counts reconcile to the dashboard KPI; empty snapshots show an explicit no-records state. Focused browser tests, typecheck and build PASS.
- WP5 withholds Finance figures until records load, avoids plotting an empty zero series, offers retry on fetch errors, and explains direct unauthorised Administration visits. All-route empty-snapshot and 360/768/1440 reflow checks PASS.
- Search found synthetic preview data and sample labels in `apps/web/src/dev/preview.ts`, `main.tsx`, `FieldReportHistory.tsx`; preserve only behind preview/dev gates.
- Protected paths: `apps/web/src/auth.tsx`, `apps/web/src/auth-session.ts`, `apps/web/src/data.ts`, `apps/web/src/file-delivery.ts`, `apps/web/src/local-files.ts`, `apps/web/src/queue.ts`, `apps/web/src/workspace-preferences.ts`.
- Next: complete the merge commit and publish the integration branch; do not publish to `main` or claim release acceptance. Continue the separate Instrument Grade and Omega work before treating the redesign as ready.
