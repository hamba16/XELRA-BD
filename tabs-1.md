# Implementation Task: Physical Tab Components & Elaborate Multi-Zone Dashboard Structure for XELRA (`ui-dashboard`)

## 1. Context & Mandatory Pre-Read Step
You are implementing UI architecture improvements for **XELRA** ("The Crossing System") inside `ui-dashboard` (`apps/web` and `packages/lab`).

**Before writing or modifying any code, read these files in full** so your changes align with existing tokens, ownership boundaries, slots, and architecture tests:
1. `ui-dashboard/DESIGN_SYSTEM.md`
2. `ui-dashboard/README.md`
3. `ui-dashboard/package.json` & `ui-dashboard/tsconfig.json`
4. `ui-dashboard/packages/lab/src/ui/tokens.css`
5. `ui-dashboard/packages/lab/src/ui/LensSwitcher.tsx`
6. `ui-dashboard/apps/web/src/style.css`
7. `ui-dashboard/apps/web/src/design/base.css`
8. `ui-dashboard/apps/web/src/design/chrome.css`
9. `ui-dashboard/apps/web/src/design/surfaces.css`
10. `ui-dashboard/apps/web/src/design/pages.css`
11. `ui-dashboard/apps/web/src/design/accessibility.css`
12. `ui-dashboard/apps/web/src/design/LiquidSegmented.tsx`
13. `ui-dashboard/apps/web/src/design/PageParts.tsx`
14. `ui-dashboard/apps/web/src/design/OverviewPanels.tsx`
15. `ui-dashboard/apps/web/src/InboxDashboard.tsx`
16. Any repository architecture tests / docs referenced in `DESIGN_SYSTEM.md` (such as `docs/design/TOKENS.md`, `docs/STATE.md`, `docs/UI_REVIEW.md`, or test files under `tests/` if present in the repo).

Also inspect at least two heavy workspace views (e.g., `ui-dashboard/apps/web/src/BusinessWorkspace.tsx`, `FinanceWorkspace.tsx`, `RequestWorkspace.tsx`, `DocumentWorkspace.tsx`, `AssetWorkspace.tsx`) to see how tabs, panels, and metrics are currently wired.

---

## 2. Strict User Parameters & System Constraints (Do Not Violate)
1. **Leave the taskbar / rail untouched:** Do **not** alter the side rail/taskbar layout, width (`248px` expanded / `76px` collapsed), hidden scrollbar, fixed account controls, header controls (theme, notifications, region), or `<768px` navigation sheet/bottom bar unless required solely for wiring a new tab/dashboard primitive without changing taskbar visuals or behavior.
2. **Concentrate on physical tab components and elaborate dashboard structure:** Upgrade flat/under-engineered tab controls into tactile, structured physical tab components and elevate dashboard layouts from basic panels into an elaborate, multi-zone operational dashboard experience suited to an enterprise multi-workspace system.
3. **Honor Crossing System design & ownership rules from `DESIGN_SYSTEM.md`:**
   - **Token authority:** `packages/lab/src/ui/tokens.css` owns shared design tokens; `apps/web/src/style.css` is the sole stylesheet entry (`tokens`, `base`, `chrome`, `surfaces`, `pages`, `accessibility`). Respect single-file selector/token ownership and any CSS/type/radius/palette budgets enforced by the repo's architecture tests.
   - **Palette & division identity:** Dark mode is the default; light mode uses muted stone-grey surfaces with faint Dreniak division arcs. Engineering uses `--brand-red` (`#991923`), Asset Management uses `--brand-indigo` (`#0d3251`), with `--brand-ink` (`#111111`) and `--brand-cream` (`#f4f0e8`). Primary actions use ink (reversed to cream in dark mode). Destructive actions keep words and icons. Status always includes text (never color alone). Division styling never implies permissions.
   - **Typography & numbers:** Montserrat Variable (with Inter fallback), type scale (`12, 13, 14, 16, 20, 24, 32, 38, 44, 52px` + sign-in display), sentence-case headings with negative tracking, and `tabular-nums` on all figures/counts.
   - **Radii & glass allowlist:** Radii `4, 8, 12, 18` (cards), `24px` (division bands), pill for status/lens controls. Backdrop blur / frosted glass (`glass*` selectors) is allowed **only** in the chrome sheet—**never** on tables, charts, or form fields.
   - **Accessibility & slots:** Minimum `44px` control height, visible keyboard focus, `prefers-reduced-motion`, `prefers-reduced-transparency`, and `forced-colors` fallbacks. Integrate cleanly with `PageParts.tsx` named slots (`Overview`, `Collection`, `Detail`, `Workflow`, `Reader`) and existing RPCs, draft storage, local queues, and permission-filtered snapshots (no synthetic records in non-dev code; explicit empty states when records are missing; text/table explanations alongside charts).

---

## 3. Design & Implementation Deliverables

### A. Physical Tab Components
Design and implement physical tab components that feel like deliberate hardware/workbench controls rather than plain text links:
- **Physical Workbench Tab Strip (`role="tablist"`, `role="tab"`, `role="tabpanel"`):**
  - Anchored inside a physical recessed/framed tab track with clear elevation contrast between inactive tab plates and the active tab face, plus a crisp active indicator bar (supporting division accent context where appropriate without implying permissions).
  - Minimum `44px` interactive height, visible `:focus-visible` ring, disabled state support, and optional **tabular count badges** and **text-labeled status indicators** (e.g., pending, action needed, draft, synced).
  - Horizontal overflow handling (smooth scroll + edge indicators/controls) for dense tab sets and full keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`).
- **Workspace / Sub-Panel Tab & Segmented Controls:**
  - Refine sub-navigation tabs and segmented switchers (`LiquidSegmented` / `LensSwitcher` / workspace view tabs) so top-level workspace tabs and inner panel/record tabs have clear visual hierarchy and unmistakable active state.

### B. Elaborate Multi-Zone Dashboard Structure
Re-architect dashboard views (starting with `OverviewPanels.tsx` / `InboxDashboard.tsx` and integrating with `PageParts.tsx` and key domain workspaces) into a structured, high-signal multi-zone layout:
1. **Command & Context Header Band:** Active workspace/view title, scope/division/country/filter context, status summary, and primary/secondary actions in a clean command bar.
2. **Signal / KPI Band:** Scannable metric cards with `tabular-nums`, period/delta indicators, sparklines/summaries where supported by data, and explicit empty states when data is absent.
3. **Primary Analytical & Operational Split:** Asymmetric desktop grid (`minmax(0, 1.65fr) minmax(0, 1fr)` or equivalent responsive grid) pairing primary operational queues/tables/charts (non-glass surfaces) with a secondary live activity, pending approvals/actions, or division/bottleneck rail.
4. **Tabbed Operational Workbench Matrix:** Embedded physical tab strip switching rich sub-views (e.g., *Overview / Queue*, *Records / Ledger*, *Workflows / Activity*, *Documents / Evidence*) while preserving active workspace context and empty/loading states.
5. **Responsive & Accessibility Polish:** Clean stacking and touch targets (`>= 44px`) across desktop, tablet, and mobile viewports, honoring reduced motion, reduced transparency, and forced colors.

---

## 4. Verification & Reporting
1. Run the project's typecheck, build, and any relevant unit/architecture/browser tests (`npm run typecheck`, `npm run build`, and existing test suites in the repo).
2. Summarize:
   - Exact files read and modified.
   - How physical tabs and dashboard zones were structured and how every constraint in `DESIGN_SYSTEM.md` and this prompt was satisfied.
   - Any remaining test/environment caveats or deferred items (do not claim checks ran if skipped or failed).
