# XELRA design system

## Direction: the working ledger

An editorial operations desk for Dreniak. A quiet slate rail frames warm paper work surfaces; ruled rows and precise document references make work easy to scan. The Division Lens and split mark remain the recognisable moment. Data, permissions and offline state remain explicit.

1. Division is identity. Engineering red and Asset Management indigo mark scope, never the primary action.
2. Give work priority. A page has a title, a short explanation and a clear action; reading precedes optional creation.
3. Use rules, not layers. Flat records and form sections replace piles of identical floating cards. Reserve the D corner for overview/approval surfaces.
4. Be precise about state. Loading is not empty; errors explain recovery; saved drafts and completed actions have distinct messages.
5. Bring the desk to the field. At narrow widths, readable labelled records replace wide generic tables. Keep financial comparisons as contained, keyboard-accessible tables where columns matter.

## Tokens

The active application theme lives in `apps/web/src/design/tokens.css`; layout and component rules live in `matte.css` and `workspace-theme.css`. Lab tokens retain their independent contract.

| Name | Hex | Role |
| --- | --- | --- |
| Ink | #202b33 | Primary actions and text |
| Paper | #f4f3ef | Working canvas |
| Sheet | #ffffff | Forms and records |
| Slate | #1c3040 | Navigation rail |
| Engineering | #991923 | Division identity |
| Asset Management | #0d3251 | Division identity |

Semantic text: success #1f6f4a, warning #8a5300, error #a3201c, info #2f6a9e. Always pair state colour with words; status badges include a marker. Dark mode uses light text and lighter semantic colours, never the light-theme brand reds as small text on a dark surface.

Typography: local Inter Variable for controls and working text; Georgia for page titles, chosen for the editorial voice and clear contrast with operational tables; system monospace for identifiers. No additional font downloads. Body and controls use tabular numerals. Scale: 12, 14, 17, 20, 24, 29, 35, 42 px expressed in rem; 12 px only for compact nonessential annotations, 14 px for metadata. Prose max-width 68ch. Line-height 1.5–1.6, headings 1.15–1.3.

Spacing: 4, 8, 12, 16, 24, 32, 48, 64 px. Controls 4 px radius; ordinary surfaces 4 px; overview/approval D corner 4/4/24/4 px; segmented controls remain pill-shaped. Elevation only on dialogs and navigation glass. Controls at least 44 px tall. Motion 120/200/320 ms ease-out, tied to focus/selection/opening. Respect OS and in-app reduced motion.

## Components and rules

- Buttons: ink primary action, bordered secondary, text actions for record names. Preserve busy/disabled states. Use action names such as Create draft, Save changes and Send request.
- Fields: real wrapping labels, required indicators, optional fields identified, native input constraints; errors are alerts and values remain intact. Shared RpcForm owns draft feedback and a persistent success status.
- Records: shared Records handles loading/error/empty separately, retry when available, labelled mobile rows, column headings and selectable record actions. Do not invent summaries for missing data.
- Tables: desktop column headers, aligned numbers, quiet row rules and hover/focus-within. Mobile record labels repeat the column meaning without duplicating accessible text. Keep scroll confined to genuine comparison tables.
- Tabs: existing pressed-button groups retain keyboard semantics and use a lower rule for selection. No new routing or persistence contract.
- Notices: text with semantic leading border; alerts for errors, status for progress/success. No timed auto-dismiss of important messages.
- Empty/loading: calm, static skeleton bars plus a status label; no animation required. Empty states say what is missing and how to continue.
- Dialogs: native dialog, clear close control, visible keyboard focus, constrained viewport height. Overlays alone receive a shadow.
- Navigation: stable mobile labels/order, current-page indication, command search, named landmarks. The rail retains restrained drafting detail; no motif behind record text.
- Icons: existing WorkspaceIcon stroke SVG family, including dashboard metrics. No icon dependency or mixed emoji set.

## Validation and evidence

See `docs/ui-upscale/REPORT.md` for exact coverage, commands, screenshots and remaining limitations. Development synthetic data is used only for local checks; this system does not change auth, APIs, schemas or deployment configuration.
