# Congestion Audit

## Evidence

Before screenshots are stored in `before/` for combined, Engineering-only and Asset Management-only synthetic profiles at desktop and mobile sizes.

## Identified causes

1. Broad equal-weight borders and dense rounded controls make tables and cards compete.
   Evidence: `apps/web/src/style.css:21-71`, `workspace-theme.css:214-223`.

2. The old workspace applies a background wash and drawing grid to the rail and multiple surfaces, so the navigation and content layer do not feel separate.
   Evidence: `apps/web/src/workspace-theme.css:82-99`.

3. Buttons and quick actions use strong glass treatment, while tables and panels also receive separate shadows and rounded borders.
   Evidence: `apps/web/src/workspace-theme.css:37-53`, `workspace-theme.css:214-223`.

4. Too many equal-weight navigation destinations remain visible. The rail has Inbox, Projects, People, Documents, Finance, Settings, Field reports, Helpdesk and Administration.
   Evidence: `apps/web/src/main.tsx:303-319`.

5. The dashboard contains a large hero, summary cards and workflow cards, while approval and notification content stack beneath it.
   Evidence: `apps/web/src/main.tsx:846-1030`.

6. Documents are presented as a broad table with lifecycle actions stacked in the final column.
   Evidence: `apps/web/src/DocumentWorkspace.tsx:23-58`.

7. The settings screen uses a second set of choice cards, chart swatches and profile cards.
   Evidence: `apps/web/src/WorkspaceSettings.tsx:82-220`.

8. The colour system changes the lens and fills several controls, but content is still mostly neutral and no section colour creates a clear hierarchy.
   Evidence: `packages/lab/src/ui/tokens.css:1-31`, `workspace-theme.css:1-12`.

9. The rail's tracked uppercase labels and repeated 3px to 12px radii create visual busyness despite the modest palette.
   Evidence: `apps/web/src/workspace-theme.css:112-149`.

10. Mobile controls remain functional, but a bottom tab bar and hidden sidebar actions can duplicate destinations.
   Evidence: `apps/web/src/main.tsx:1249-1270`.
