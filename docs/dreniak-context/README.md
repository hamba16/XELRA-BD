# Dreniak in XELRA

## Agent prompt

Work from the XELRA repository root. Read AGENTS.md, docs/IMPLEMENTATION.md, docs/decisions/2026-12-05-vercel-only.md, [the staff map](people.json) and [the content guide](CONTEXT.md). Preserve unrelated work. The goal is a familiar Dreniak workspace with the same navigation, information density and access boundaries.

### First priority • four people, four existing profiles

Trace apps/web/src/role-catalog.ts, dev/sample-profiles.json, dev/profiles.ts, RoleExplorer.tsx, main.tsx and the existing People detail view. Check each ID against the current catalogue before editing. Use people.json as a human-reviewed correspondence table. Preserve synthetic profile names, IDs and sign-in isolation. Keep the real names and portraits in this documentation folder under the current repository rules. Do not import this folder into the app, seed real identities, publish portraits or provision users. If a verified staff directory is later authorised, bind by confirmed staff ID through its approved data channel. Never infer identity from initials, names or email. Use the existing avatar slot and supplied crop only there.

| Person | Existing reference | Intended presentation |
| --- | --- | --- |
| Darren Kamunuga | dev-central-director | Central Director with Asset Management oversight. Reflect the requested Asset Management Director remit in the AMG view of the same profile. Keep the combined view. No second account or new role. |
| Derrick Nkurunungi | dev-engineering-director | Engineering Director, responsible for divisional delivery review. |
| Tania Judith Bita Olielo | dev-legal-consultant | Legal Consultant, Corporate. The reference profile has empty permissions and role codes. The catalogue marks legal_consultant as planned. Keep it informational. |
| Jude Karamura | dev-engineering-pro-consultant | Senior technical adviser in Engineering. Retain Engineering Pro-Consultant as the title and staff as the role. Surface technical review expertise without director rights, line management or delegated approval. |

### Second priority • a small content pass

1. Trace dev/samples.ts and dev/workflows.ts through the existing project, document, asset and field-report subviews. Check tests for exact string dependencies. Record what is already populated. Leave sound content alone.
2. Choose at most one existing detail per division from the guide. Improve a short description or review question in place. Keep sample labels, stable references, dates, budgets, totals, country settings and status transitions intact. Use British English. No new dashboard sections, navigation, promotional copy or extra seed rows in this pass.
3. Keep the public cases as editorial references. Skip any suggestion that would imply a real client engagement, approval, payment or completed workflow. Leave absent integrations accurately described. Avoid attributing sample actions, spending or decisions to real people.
4. Inspect both division views and the combined view at narrow and desktop widths. Verify linked records still open, counts match baseline, legal remains unprivileged and Jude retains staff scope. Follow repository checks for changed code. Confirm production output excludes development samples and all handoff files. Report evidence, skipped items and any remaining entitlement decisions. No deployment or hosted changes.

Stop after the smallest coherent pass. If only the staff correspondence was requested, the supplied map completes that task.
