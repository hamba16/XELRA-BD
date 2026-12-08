# XELRA design system

## Direction: quiet control at the working ledger

XELRA is Dreniak’s operations workspace. Warm paper, solid work surfaces, ruled records and a quiet ink rail keep attention on decisions and durable records. Engineering red and Asset Management indigo identify scope. The Crossing mark belongs to the product; Dreniak remains a restrained endorsement.

1. Division is identity. Engineering red and Asset Management indigo mark scope, never the primary action.
2. Give work priority. A page has a title, a short explanation and a clear action; reading precedes optional creation.
3. Keep data on solid surfaces. Tables, forms, charts, records and figures stay matte; glass is for floating navigation and overlays.
4. Be precise about state. Loading is not empty; errors explain recovery; saved drafts and completed actions have distinct messages.
5. Bring the desk to the field. At narrow widths, readable labelled records replace wide generic tables. Keep financial comparisons as contained, keyboard-accessible tables where columns matter.

## Tokens

`apps/web/src/design/root-tokens.css` is the application token source. It follows the supplied XELRA token JSON; `apps/web/src/design/brand.css` applies those values to the current shell and data components. The lab keeps its separate component contract.

| Name | Hex | Role |
| --- | --- | --- |
| Ink | #111111 | Text and corporate context |
| Paper | #F4F0E8 | Light canvas |
| Sheet | #FFFFFF | Light work surfaces |
| Rail | #000000 | Navigation and dark brand surfaces |
| Engineering | #991923 | Official Dreniak Business Red and division identity |
| Asset Management | #0D3251 | Official Dreniak Indigo and division identity |

The intermediate red and indigo tints are approximate samples from the supplied CMYK guideline PDF. Status colours have separate semantic tokens and always appear with a text label. Dark mode uses the sampled lighter division tints for small text.

Typography uses the self-hosted Inter Variable font from `@fontsource-variable/inter` for navigation, data, forms and headings. Numbers use tabular figures; identifiers use the system monospace stack. Buttons and fields keep 44 px minimum targets. Standard control and card radii are 8 px and 12 px; the signature corner is 28 px 6 px 28 px 6 px and is reserved for sign-in and dashboard figures.

Spacing: 4, 8, 12, 16, 20, 24, 32, 40, 56 and 72 px. Elevation belongs to dialogs and floating navigation. Motion stays tied to focus, selection or opening; respect OS and in-app reduced motion.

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

## Brand assets and placement

The supplied XELRA artwork is available under `apps/web/public/brand/xelra/`. Sign-in pairs the supplied dark product wordmark with its descriptor and quiet “by Dreniak” endorsement. The expanded rail uses the product wordmark, the collapsed rail uses the symbol tile, and the app uses the supplied favicon, installed-app icons, share card and crossing pattern. The signed-in shell identifies XELRA alone; “by Dreniak” appears in the footer.

The Crossing appears in the supplied mark, division accents, the layered page and navigation rules, the signature corner, and the sign-in pattern. It does not sit behind records or charts. Dreniak Decoded assets are not XELRA assets and are not used in the product.

## Dashboard application

Keep the current dashboard zones tied to the authenticated snapshot and existing data sources. Use the brand’s cream canvas, solid surfaces, Inter type, division accents and signature corner where a tile represents a real metric. Omit unavailable modules and figures; use the existing honest empty and limited states.

## Validation and evidence

See `docs/ui-upscale/REPORT.md` for exact coverage, commands, screenshots and remaining limitations. Development synthetic data is used only for local checks; this system does not change auth, APIs, schemas or deployment configuration.
