# XELRA workspace design system

XELRA is the product identity. Dreniak Limited is its parent enterprise; the split D mark and restrained drafting grid carry the Engineering and Asset Management heritage. The dashboard reference supplies hierarchy and density, not business figures or invented trends.

## Ownership and cascade

- `packages/lab/src/ui/tokens.css` owns brand ramps, light/dark semantic surfaces, division lenses, section identity, Inter and Georgia typography, system monospace, spacing, radii, elevation and motion.
- `apps/web/src/style.css` is the **only application CSS entry point**. It imports the shared tokens into `tokens`, defines component and responsive rules in `workspace`, and places user accessibility preferences in the final `accessibility` layer.
- Components, including lazy document readers, do not import global styles. Navigating to a feature must not change the cascade.
- The former web token, workspace-theme, glass, matte, data-craft, shell-motion, canvas-art and reader sheets have been consolidated. Edit the owning rule; do not append another theme override sheet.
- Component geometry uses classes. Inline values remain appropriate for measured segmented-control positions, chart geometry and actual data-dependent widths.

## Brand and semantics

| Purpose | Light | Dark |
| --- | --- | --- |
| Canvas | Warm grey `#f4f3ef` | Obsidian `#0e0f11` |
| Working surface | White `#ffffff` | Slate `#15171a` |
| Primary text | Ink `#202b33` | Cream `#f5f1e8` |
| Primary action | Ink, white label | Pale slate, ink label |
| Navigation rail | Slate `#1c3040` | Obsidian `#0b0c0d` |
| Engineering identity | `#991923` | Readable red tints |
| Asset Management identity | `#0d3251` | Readable indigo tints |

Actions never derive their colour from `--section` or `--lens`. Success, warning, danger and information tokens are separate; visible status text and icons accompany them. Glass is limited to navigation and overlays, with solid fallbacks. Data surfaces remain opaque. Architectural artwork is decorative and excluded from assistive technology; it stays in the sign-in panel, rail and dashboard heading area.

Inter Variable is locally bundled, with system fallbacks and tabular figures. Georgia is used for page titles, and identifiers use system monospace. `--t-*` is the shared type scale; `--s1` through `--s8` are the 4–64px spacing scale. Controls and ordinary surfaces use 4px corners, chrome 16px and segmented controls the pill token. The D corner is 4px 4px 24px 4px for signature surfaces. `--z-*` names decoration, content, rail, sticky chrome, mobile navigation and notices. Native dialogs use the browser top layer.

## Components and behaviour

`WorkspaceNavigation` owns the desktop rail. `InboxDashboard` owns scoped metrics, approvals, quick actions and request history. `DivisionWorkspace`, `DraftForm`, `OperationsHealth` and `DesignStylePage` separate their presentation from the session owner. `main.tsx` retains Supabase Auth, identity-keyed remounting, backend selection, profile preferences, queue ownership and route composition.

Shared `LoadingState` provides labelled skeletons; `LoadState` adds an alert and retry. `EmptyState` provides explanatory copy and an action. Forms preserve their profile-scoped drafts and display validation, busy, error and saved states. Operational charts use returned records and native progress semantics; missing progress is labelled unavailable. Finance keeps its shadow/draft notices.

The rail can be manually collapsed to 76px; widths up to 1200px use a 200px rail, and widths at or below 760px switch to bottom navigation. Dashboard priorities stack at 1100px, and summary/action grids use two columns on phones. Content reflows at 320px; tables that require horizontal scrolling retain named, keyboard-focusable regions. Interactive controls retain at least 44px target height. Route changes focus the destination main region after command-dialog closure; Escape restores the search trigger.

## Validation boundary

See `UI_REVIEW.md` for this pass's commands and evidence. Automated browser checks use isolated synthetic profiles. Local tests cannot certify hosted Supabase Auth, private storage delivery, physical-device behaviour, screen-reader speech or field performance. Backend interfaces, API schemas, SQL, Worker delivery, PWA registration and hosting routes are outside this visual change.
