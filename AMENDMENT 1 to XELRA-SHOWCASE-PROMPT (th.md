AMENDMENT 1 to XELRA-SHOWCASE-PROMPT (the owner has answered the open questions). This supersedes section 13 and any conflicting line in sections 3, 6, 7, 8 and 10 of that prompt. Everything else in that prompt still applies, including all hard rules.

STEP 1: SYNC BEFORE YOU BUILD (do this first, no questions)
1. Re-read XELRA-SHOWCASE-PROMPT.md in full, then docs/STATE.md, docs/showcase/PLAN.md, DECISIONS.md and CHECKPOINT.md, and run git log and git status.
2. Work out which batches (1 to 13) are done, partly done or untouched. Write a short reconciliation at the top of docs/showcase/CHECKPOINT.md: batch, status, what this amendment changes in it.
3. Do not redo finished work. Where finished work conflicts with this amendment, correct it with edits and new forward-only migrations (never edit existing migrations). Then continue with the remaining batches in order, applying the amendment as you reach each one. Record every amendment decision in DECISIONS.md.

STEP 2: THE ANSWERS (treat as requirements)

A. Approval thresholds are data, not constants.
- Build an editable approval ladder: ranges per request kind, currency and country, with approver role per rung. Only Directors and the Finance Manager (finance head) can create or change a ladder. Every change is versioned, effective-dated, audited with before and after values, and never alters decisions already made. Add a "pending Dreniak confirmation" label until a Director marks the ladder confirmed. Preserve separation of duties and the 5-day delegation expiry. Seed no real amounts: ship the empty-state guided form plus the editable defaults from section 13 clearly labelled as defaults.

B. Multi-currency with a switchable reporting currency.
- Base and display currency is a setting changeable by Directors and the Finance Manager. Currencies enabled: UGX, GBP, USD, EUR, KES. Switching changes display and new-report conversion only. Stored transaction ounts, captured rates and base amounts never change. Dashboards and reports must show the active currency and rate date. Reports default to base but can toggle to any enabled currency using the rate on or nearest before the report date.

C. One legal entity: Dreniak Limited, operating in Uganda, Kenya and the UK.
- Replace the per-country entity idea. org.entity holds a single entity, Dreniak Limited. Countries are operating regions (branches) of it. Each country record may hold optional editable registration details (company, tax, social security and data protection registration numbers, registered address) that start empty, entered by Directors or Admin. Do not rename or alter the existing Uganda legal-name wording anywhere else; this is display and data only.

D. Kenya is fully launched and at parity with Uganda and the UK.
- Status active for all three. Remove every "opening" wording and any Kenya-only launch checklist. Replace it with one generic "Country setup completeness" panel in admin that applies equally to all countries (primitives configured vs not), never pre-ticked. Kenya gets the same holiday calendar slot, tax profile structure, bank and mobile money primitives, clock, Region filter and report breakdowns as the others.

E. Country primitives are toggles in Director and Admin settings, for every country.
- Build a Settings > Countries and Primitives page. Per country, individually toggle: VAT, income tax / payroll tax (PAYE), social security and pension, withholding tax, public holiday calendar, bank formats, mobile money, currencies, e-invoicing, data protection notice set. Each shows state: off, on without rates, on with verified rates, on and owner accepted. Rates follow hard rule 5 (verified source and date, owner_accepted=false, or empty with an Add rates form). Toggling writes an audit event. Toggled-off primitives disappear from forms and reports for that country without deleting data. Defaults: structure on, rates empty or unverified, nothing claimed as certified.

F. Banks and mobile money primitives (assumed, all verified via search if you can, otherwise labelled unverified).
- UK: sort code plus account number and IBAN validation, Faster Payments, BACS and CHAPS payment references, statement import (CSV, OFX, MT940, CAMT.053), Open Banking connector interface scaffolded and disabled.
- Uganda: bank account and EFT/RTGS references, statement import, mobile money (MTN MoMo, Airtel Money) as adapter interfaces plus CSV statement import.
- Kenya: bank account, PesaLink / EFT / RTGS references, statement import, mobile money (M-Pesa, Airtel Money) adapter interfaces plus CSV import.
- All connectors stay disabled with the subtle setup reminders from section 8. Supplier, staff and client payment-detail forms show only the formats for countries that are toggled on.

G. DreniakSite is the reference for real Dreniak content.
- It is the repo named DreniakSite on this machine's Desktop. Locate it (check Desktop\DreniakSite first, then D:\PROBOOK\DreniakSite). Treat it as read-only: never commit to it, never copy secrets or .env files. Lift from it: sector lists, the six Asset Management stage names, Engineering sector wording, partner names (NK Udada Foundation, DBAM-UK, AG Rosa) only as reference options never as live records, brand tone, and team titles. Do not lift the case-study projects as XELRA records. If it cannot be found, use the generic lists in section 4 and say so in DECISIONS.md.

H. Walkthrough layer plus templated live modules, both visible for the client call, with a settings archive toggle.
- Keep both: live modules rich with templates and guided empty states, and the isolated Walkthrough layer with "Example only" badges.
- Add Settings > Walkthrough for Directors and Admin: (1) Show or hide toggle, (2) one-click "Archive walkthrough" that hides all walkthrough routes, nav entries, badges and sample tasks for everyone, (3) optional auto-archive date after which it archives itself through the job queue, (4) restore option, kept for Directors and Admin. Every change is audited. Walkthrough content must never write to or read from live tables, and archived state must leave no trace in navigation, search, command palette or reports. Add tests for all of that, including a test that the live app is complete and coherent with the walkthrough archived.

STEP 3: CONTINUE
After syncing, apply A to H, then continue the remaining batches in order with the same gates (typecheck, tests, build, browser tests including axe, infra check, database tests and lint, secret scan, palette and Omega 0). Update docs/STATE.md, STATUS_MATRIX.md, DEMO_SCRIPT.md and ACCEPTANCE_PACK.md to reflect the amendment, and leave the label discipline intact: nothing is production ready, owner accepted or hosted accepted unless evidence exists. Keep the Walkthrough, country toggles and approval ladder editing in the demo script so the client call can show them. Finish with the short final message listing what changed, what remains for hosted or owner acceptance, and any assumption you still had to make.