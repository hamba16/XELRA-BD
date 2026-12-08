# Profiles, sample roles and document hub

Sign in as IT Admin, choose **View as…** in the top bar, then **Explore sample roles**. The **Sample roles** navigation entry opens the same workspace at `/profiles`. Samples exist independently of account invitations or first login. Search by role or purpose, filter by division, then select a profile.

Each sample shows its principal, role assignments, division context, responsibilities, implementation boundaries and permission scopes. The Assignments section includes a disposable practice checklist. Documents opens locally generated sample text and downloads labelled copies. Reset sample clears practice tasks; Exit preview returns to the catalogue. Switching profiles also clears practice tasks. The signed-in account and its real permissions never change.

| Intended user | Role model |
|---|---|
| Central Director | `central_director` with company-wide seeded scope |
| Engineering Director | `director_eng` with division scope |
| General staff | `staff` with own-record permissions; project access needs membership |
| Finance Manager / Finance Officer | Separate `finance_manager` / `finance_officer` permission bundles |
| HR Lead | `hr_lead` |
| IT Administrator | `it_admin` technical operations scope |
| Platform Support | `platform_support`; live View as also requires the feature switch and eligible target |
| Client / Contractor / Auditor | Separate seeded roles; membership, assignment or delegation determines access |
| Engineer / Pro-Consultant / Team Lead | Example job personas using Staff; titles alone confer no management or approval rights |
| Asset Manager / Analyst / Surveyor | Example AMG job personas using Staff; broader register authority requires an explicit grant |
| Legal Consultant | Planned, unassigned reference persona; no implemented legal role or access bundle |

The catalogue in [role-catalog.ts](../apps/web/src/role-catalog.ts) is checked against the effective role and permission seed by actual migration tests. It is reference material, not a database seed. Current people, status, assignment dates, delegation, project membership, divisions and RLS remain authoritative. The hosted audit results are recorded separately in [STATE.md](STATE.md); absent employees have not been fabricated.

**Live accounts · read-only** is a separate choice in View as. It requires a valid Platform Support session, reason and eligible target. Protected real accounts remain excluded. If there are no eligible live accounts, the dialogue explains this and offers Sample roles. An active live View as session must end before sample access is available.

Open **Documents**, then **Browse templates**, to find blank outlines across engineering, assets, corporate/director, finance, HR and external collaboration. Edit an outline and download Markdown or text. Users with document creation permission can choose **Use template** to prefill a numbered draft. Each profile/template keeps its own tab draft, separate from the blank-document draft. The outline remains editable and subject to the document excerpt byte limit. Creating a draft does not release or approve it; private attachments retain the existing controlled upload and reader workflow.

The Operations navigation provides project work checklists, maintenance checklists, purchasing drafts/requisitions, equipment custody and the property portfolio according to the signed-in user's permissions. Their screens state the supported workflows. Dedicated stock accounting, recurring maintenance, lease/rent administration and purchase-order release are not implied by these screens. See [IMPLEMENTATION.md](IMPLEMENTATION.md) for the module boundaries.
