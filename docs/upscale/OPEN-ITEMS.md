# Open items and evidence boundaries

## Current baseline blockers

- **Omega FAIL:** 10,018 across 264 refreshed-main renderings; expected 0. This is a repeated rule-hit sum, not a count of distinct bugs. Counter totals and heuristic limits are documented in `GATES.md`.
- **Browser FAIL:** `brand-system.spec.ts` waits for a staff-only “Request leave” action without establishing a staff principal. Fix the test fixture or the actual flow only after confirming intended behavior.
- **Token/palette OPEN:** strict palette check reports 47 colour literals outside the design directory. `packages/lab/src/ui/tokens.css` has two source import paths; multiple design CSS files also redefine root tokens.
- **Release-header BLOCKED:** local generation needs valid public Supabase and file-service HTTPS origins. Do not substitute example origins or inspect/publish secrets to make this check green.
- **Not covered:** complete manual keyboard/screen-reader review, 200%/400% zoom, physical iPhone/Android, field-network Core Web Vitals, and WebKit parity.

## Product and operational boundaries

- Hosted Auth0, Supabase, private-file authorization, R2 delivery, and production acceptance were not tested. No deployment, hosted migration, DNS change, or release was performed.
- Existing approvals are terminal and expose no undo RPC. Any cancellation must occur before the decision RPC; do not claim an already recorded decision was reversed.
- A private viewer must use existing authorized byte delivery. Office preview falls back to explicit download; no public object URL or third-party Office embed.
- Keep synthetic development profiles isolated from production authentication/data. Production bundles must continue excluding the switcher and its markers.
- Preserve RLS/API authority, role and division boundaries, per-profile offline queue isolation, and conflict visibility. Never place service credentials in browser variables.
- Use distinct persistent names for topbar and rail if view transitions are used; duplicate transition names abort the transition.
- Motion remains short and must honor reduced-motion preferences. Do not reuse the older 700ms Sparkline timing.
- Earlier Working Ledger and Instrument Grade progress below/alongside this ledger is historical only; V3 gates are authoritative.
