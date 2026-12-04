# XELRA UI upscale — 1 December 2026

## Direction and scope

The **working ledger** combines warm paper work surfaces, a slate drafting rail, editorial page titles and precise operational text. The split Dreniak mark and Division Lens remain the signature. Engineering red and Asset Management indigo identify scope; primary actions use ink.

The work covers the shared shell, sign-in presentation, inbox, approvals, request history/details/forms, projects and division homes, people, documents, finance, helpdesk, registers, checklists, audit/administration, field reporting, settings, command search, not-found and the development style reference. It preserves the existing stack and routes.

## What changed

- Fixed the glass/sidebar cascade conflict that caused the rail to participate in layout and lose its dark background. Scoped the segmented highlight to its own control. Tablet layouts now use the mobile shell before the work area becomes compressed.
- Consolidated content shapes, typography and action styling. Removed repeated glass buttons, hover lift, oversized rounded headers, the sign-in lens demonstration image and duplicate mobile Settings chrome. Limited the existing building image to the dashboard heading area.
- Added labelled mobile rows for shared records, documents and requests. Preserved real table/row/column semantics and keyboard record actions.
- Made document creation an optional disclosure above search. Grouped project administration and employment management behind explicit disclosures, keeping forms mounted so drafts survive closing and reopening.
- Unified mobile navigation labels and order. Retained command navigation, the sidebar collapse control, native dialog and visible focus.
- Added shared static loading placeholders, retry actions, distinct empty/error states, required indicators, inline native-constraint feedback and persistent save confirmation. Replaced ambiguous Save/Submit copy with Save changes/Send request or existing task-specific actions.
- Applied the same surfaces and spacing to finance subviews, registers, audit, helpdesk discussion, checklist runs, field queues and settings. Existing permission and lifecycle controls remain intact.

## Minimal behaviour changes

Presentation only: native disclosures for optional management/create forms; responsive record presentation; stable mobile navigation; local inline validation messages; retry buttons call the existing reload function; successful shared forms no longer immediately overwrite their confirmation with a draft message or recreate the cleared draft. No business rules, API contracts, data models, authentication, integrations, environment files or deployment configuration changed.

## Assumptions and judgement calls

- Staff, managers, field workers and authorised external users need scannable records and reliable feedback more than decorative motion. The practical floor is a small phone, keyboard input and an unreliable connection.
- Kept the existing locally bundled Inter for operational text; used the system Georgia family for editorial headings. No new dependency, font download or image asset was added.
- The application remains pre-production. Synthetic names, records and role fixtures in screenshots are development-only evidence; they are not shipped production data.
- Existing visual assertions were updated only where the requested design intentionally changed: control radii, stationary hover, bounded dashboard image, action labels, disclosures and stable Settings navigation. Behavioural assertions remain.

## Coverage and validation

Final browser results are recorded after the last corrective pass. The repeatable capture command is:

```powershell
$env:XELRA_UI_CAPTURE = 'after'
npx playwright test --workers=2
```

`tests/browser/ui-upscale.spec.ts` covers route reflow at 360, 768 and 1440 px, serious/critical axe findings (including contrast), a dark mobile route sweep, all register options, management disclosures, synthetic IT/client/contractor/auditor homes, shell geometry, segmented-control bounds, loading/error/empty distinctions and form validation/failure/busy/success feedback. Existing suites cover approval decisions, request withdrawal/drafts, document lifecycle, upload retry, offline photos, reconciliation, checklist lifecycle, keyboard shortcuts, forced colours, reduced display options and 320 px with doubled text.

Build/type/infrastructure checks and `npm test` pass. There is no standalone lint script in this repository. The production build checks development-code exclusion and compressed JavaScript budgets. Exact final counts and size are added below after validation.

## Evidence

Before and after PNGs are in [before](before/) and [after](after/), named by screen and viewport width. Dark captures and restricted-role homes are additional after evidence. The original before `admin-*` captures show the director's guarded route; `it_admin-360.png` exercises the actual IT home with an isolated synthetic role. Full-page screenshots capture a fixed mobile bar at the viewport boundary; scroll interaction is separately exercised by browser tests.

## Remaining acceptance boundaries

This is local Chromium evidence. Physical iPhone/Android behaviour, Safari, screen-reader speech, real browser zoom at 400%, live authentication/private-file delivery and field network performance remain unverified. No Lighthouse or real-user Core Web Vitals result is claimed. Provider acceptance and deployment remain separate. Build warnings about the existing large Auth0-containing entry chunk and Auth0's `use client` directive remain; the repository's compressed-bundle gate passes.

Recommended follow-up: run the same core tasks on a physical phone and with a screen reader using an authorised staging environment. This is outside the code-only visual pass.
