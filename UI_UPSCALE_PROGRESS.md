# UI upscale progress

XELRA is Dreniak's operations workspace: staff review approvals, maintain project and document records, handle people and finance workflows, and capture field notes on desktop or mobile, including unreliable connections.

## Plan

1. Map the shell, shared primitives, feature routes and nested workflows; capture baseline.
2. Implement the design contract in DESIGN_SYSTEM.md: editorial headings, ruled work surfaces, Division Lens identity, ink actions, restrained navigation glass.
3. Apply shared components and resolve unique screen issues; capture 360/768/1440 px evidence.
4. Exercise forms, errors, empty/loading/success, keyboard, offline and themes. Run required checks, inspect diff, commit grouped changes, remove this scratch file.

## Audit

- S1: Generic record lists announce empty results during loading/errors; a missing result must not look like a confirmed empty register.
- S1: Tablet layout inherits a desktop rail and compressed work area; mobile tables need readable labelled records.
- S2: 19 radius values, mixed cream/slate tokens, repeated glass/shadow effects and generic rounded page headers obscure hierarchy.
- S2: Forms use generic Save/Submit actions; successful RPC forms immediately overwrite Saved with Draft saved.
- S2: Document creation precedes search; primary reading task requires scrolling through a form.
- S2: Mobile settings changes navigation labels/order; unify the shell.
- S3: Repeated all-caps headings, Unicode dashboard symbols, question marks in loading copy.
- Static unlabeled-input candidates are false positives: controls have wrapping labels.

## Screen/state checklist

Source mapped; browser baseline and after review pending for each. Shared loading/error/empty states tested with a synthetic backend only. No live identities or services.

| Screen | Baseline | Applied | 360/768/1440 | States / flows |
| --- | --- | --- | --- | --- |
| Sign-in / opening / auth error | pending | pending | pending | preserve auth |
| Inbox / approvals / request history and detail | pending | pending | pending | approve/reject/withdraw/filter/draft |
| Request forms | pending | pending | pending | required/error/success/draft |
| Projects / overview / milestones / activity | pending | pending | pending | create/edit/member/discussion |
| Engineering / Asset Management | pending | pending | pending | scoped empty and populated |
| People / leave / timesheets / employee forms | pending | pending | pending | allowed and restricted |
| Documents / list / grid / history / upload | pending | pending | pending | filters/create/revision/retry |
| Finance overview / records / payroll / journals / reconciliation | pending | pending | pending | empty/chart/import/export/form |
| Helpdesk / ticket detail / calendar | pending | pending | pending | create/discussion/lifecycle |
| Registers / custody / all module options | pending | pending | pending | filter/edit/empty |
| Checklists / runs / templates | pending | pending | pending | create/complete |
| Audit / administration / health | pending | pending | pending | loading/error/verification |
| Field capture / queue / synced history | pending | pending | pending | offline/save/sync/retry |
| Settings / profile / appearance | pending | pending | pending | light/dark/density/contrast |
| Command dialog / not-found / development style reference | pending | pending | pending | keyboard/focus/empty |

## Checks

Passed: typecheck, npm test (Node, Python and lab), production build and bundle/dev-code gates, infra:check. Focused shell geometry and shared-state regression tests passed. 360/768/1440 light-route sweep passed overflow and axe checks; screenshot capture now waits for the rail transition to finish. Full browser suite, dark sweep and external/IT synthetic role checks running.

All checklist rows have shared-system styling applied. Browser review completed for baseline; after review in progress. Documents now have a native create disclosure and mobile labelled rows; requests use labelled rows; project and employment administration are disclosures; Settings uses stable shell navigation. No lint script exists; use existing static/type/build gates. Production acceptance is outside this visual pass.
