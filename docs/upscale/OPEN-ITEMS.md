# Open items and evidence boundaries

## Current baseline blockers

- **Omega FAIL:** 8,627 across 264 renderings on 5 December; expected 0. This is a repeated rule-hit sum, not a count of distinct bugs or a WCAG score. See the dated details in `GATES.md`.
- **Branch/CI PARTIAL:** `upscale/v3` remains divergent from production `main`; main's last CI run failed the CSS-entry test, which passes on V3. No V3 push workflow run has been recorded.
- **Palette OPEN:** the strict palette scan has not been rerun against the current V3 working tree; the previous 47-literal result is a dated baseline.
- **Hosted release acceptance OPEN:** the user has paused custom-domain and DNS work. Do not substitute example origins or claim host/TLS acceptance.
- **Not covered:** complete manual keyboard/screen-reader review, 200%/400% zoom, physical iPhone/Android, field-network Core Web Vitals, and WebKit parity.

## Product and operational boundaries

- Hosted Auth0, Supabase, private-file authorization and R2 delivery still need end-to-end acceptance. No deployment, hosted migration, DNS change or release was performed in the 5 December pass.
- Existing approvals are terminal and expose no undo RPC. Any cancellation must occur before the decision RPC; do not claim an already recorded decision was reversed.
- A private viewer must use existing authorized byte delivery. Office preview falls back to explicit download; no public object URL or third-party Office embed.
- Keep synthetic development profiles local to Vite development. Production bundles reject the switcher and its markers; hosted Preview-specific Auth0/Supabase variables are removed from source.
- Preserve RLS/API authority, role and division boundaries, per-profile offline queue isolation, and conflict visibility. Never place service credentials in browser variables.
- Use distinct persistent names for topbar and rail if view transitions are used; duplicate transition names abort the transition.
- Motion remains short and must honor reduced-motion preferences. Do not reuse the older 700ms Sparkline timing.
- Earlier Working Ledger and Instrument Grade progress below/alongside this ledger is historical only; V3 gates are authoritative.
