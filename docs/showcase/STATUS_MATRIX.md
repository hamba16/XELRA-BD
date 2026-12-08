# Showcase status matrix

Date: 2026-12-08. Amendment 1 is authoritative for country/entity, editable ladders, reporting preference, primitives and walkthrough archiving.

Batch 1 implementation is locally tested, including synthetic browser evidence. Reference resources are implemented; their text needs owner acceptance and policies require legal review. Definitions do not implement report execution or specialised transactional lifecycles. All hosted acceptance remains unverified. Current per-module implementation boundaries are generated in [IMPLEMENTATION](../IMPLEMENTATION.md).

| Module | Implemented boundary | Showcase extension still planned |
|---|---|---|
| Home | Permission-scoped snapshot | Country breakdown, complete role cockpits |
| Requests | Submission/decisions/withdrawal/history | Effective-dated editable ladders and confirmation |
| Projects | Register, milestones, progress | Complete division delivery lifecycle |
| Documents | Controlled drafts/revisions, private reader, reference library | Hosted R2 acceptance; policy-specific legal review/acknowledgement |
| Field reports | Profile-scoped offline capture and sync | Device/hosted-file acceptance and work-order cost integration |
| Engineering | Division overview and authored delivery resources | Dedicated work orders, certification and billing |
| Asset Management | Registers, surveys and division resources | Recurring maintenance, lease/rent workflows |
| People | HR registers and assigned checklists | Recruitment/appraisal transitions and reminders |
| Finance | UGX workflow records, shadow payroll, local reconciliation; exact money utilities | Captured multi-currency records, reporting preference, tax primitives, milestone billing |
| Work Orders | Reference starters and existing checklist execution | Dispatch, cost roll-up and contract certification |
| Maintenance | Reference starters and asset checklists | Recurrence, meters, spares, downtime/cost ledger |
| Procurement | Requisitions, draft orders/bills and supplier register | Confirmed orders, receipt/match/payment lifecycle and full SoD |
| Inventory | Equipment/custody register | Stock movements, weighted-average valuation, stocktake |
| Real estate | Property portfolio | Lease terms, schedules, invoices/receipts and arrears |
| Helpdesk | Tickets and private threads | Accepted external delivery and connector integration |
| Administration | Existing health/audit tools | Connectors, queue and backup acceptance |
| Settings | Account/appearance, personal time zone and Countries and Primitives | Hosted country acceptance; reporting preference; ladder editor; walkthrough archive |
| Sample roles | Existing isolated reference practice | Guided role walkthroughs, audited show/hide/archive/restore and scheduled archive |

Evidence labels: implemented means code exists; locally tested means the recorded checks ran; synthetic browser evidence is isolated local UI verification; needs hosted acceptance and needs owner acceptance are separate gates. [CHECKPOINT](CHECKPOINT.md) records the current batch and [ACCEPTANCE_PACK](ACCEPTANCE_PACK.md) records unresolved gates.

Batch 2 adds one legal entity and three active operating regions; Director/Admin Region and clock controls; country assignment on visible records; personal notification time zones; and Countries and Primitives. Optional registrations and primitive values start empty. Changes are versioned and audited; source verification and Director acceptance are separate manual actions. Filtering precedes page limits, retains unassigned records and preserves permissions. Requests, checklists, personal history, payroll and journals remain workspace-wide, as disclosed beside the filter.

Country controls are implemented and locally tested with synthetic browser evidence. Hosted migration/API acceptance and owner review remain required. Configuration structures do not implement statutory calculations or certify values.
