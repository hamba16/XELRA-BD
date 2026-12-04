# Upscale v2 state

- Package: WP0 complete, WP1 next.
- Active branch: `upscale/v2`, cut from `ui-upscale` at `957de82`.
- Branch tips: `main` `81e8529`, `preview/development-profiles` `14a409d`, `ui-upscale` `957de82`.
- Branch scan: main has 3 commits not on preview; preview has none not on main. UI branch is 4 commits ahead of main and lacks its latest commit.
- Worktree was clean before this file. No application or auth source has been edited for v2.
- Baseline: `npm run typecheck` PASS; `npm run build` PASS. Build warns main chunk exceeds 500 kB.
- CSS: `apps/web/src/style.css` 2410 lines; `packages/lab/src/ui/tokens.css` 165 lines. Only app CSS import found is `style.css`.
- Search found synthetic preview data and sample labels in `apps/web/src/dev/preview.ts`, `main.tsx`, `FieldReportHistory.tsx`; preserve only behind preview/dev gates.
- Protected paths: `apps/web/src/auth.tsx`, `apps/web/src/auth-session.ts`, `apps/web/src/data.ts`, `apps/web/src/file-delivery.ts`, `apps/web/src/local-files.ts`, `apps/web/src/queue.ts`, `apps/web/src/workspace-preferences.ts`.
- Next: create `upscale/v2`, commit WP0 docs, audit current UI and define single token layer.
- Known conflicts: preview branch is materially behind main; v2 will overlap main UI files. Do not merge until parity procedure.
