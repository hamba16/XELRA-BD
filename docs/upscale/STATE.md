# Upscale v2 state

- Package: WP3 complete, WP4 next.
- Active branch: `upscale/v2`, cut from `ui-upscale` at `957de82`.
- Branch tips: `main` `81e8529`, `preview/development-profiles` `14a409d`, `ui-upscale` `957de82`.
- Branch scan: main has 3 commits not on preview; preview has none not on main. UI branch is 4 commits ahead of main and lacks its latest commit.
- WP1 aligned shared palette, type and corner tokens with `docs/DESIGN_SYSTEM.md`; page titles now use Georgia and identifiers use system monospace.
- WP1 checks: `npm run typecheck`, `npm test`, and `npm run build` PASS. Build gzip is 243066 bytes of the 256000-byte budget; main chunk warning remains.
- One active token source is imported by `apps/web/src/style.css`; app CSS variable audit found no undefined design tokens.
- WP2 removed the unrelated default inbox action from shared empty states. Explicit screen-specific actions remain supported; focused state browser test and typecheck PASS.
- WP3 marks the mobile Projects route as current for project users; focused 360px browser test and typecheck PASS. Authentication, route and permission logic remain unchanged.
- Search found synthetic preview data and sample labels in `apps/web/src/dev/preview.ts`, `main.tsx`, `FieldReportHistory.tsx`; preserve only behind preview/dev gates.
- Protected paths: `apps/web/src/auth.tsx`, `apps/web/src/auth-session.ts`, `apps/web/src/data.ts`, `apps/web/src/file-delivery.ts`, `apps/web/src/local-files.ts`, `apps/web/src/queue.ts`, `apps/web/src/workspace-preferences.ts`.
- Next: review the snapshot-backed dashboard and improve its visual hierarchy without adding sample figures or changing data contracts.
- Known conflicts: preview branch is materially behind main; v2 will overlap main UI files. Do not merge until parity procedure.
