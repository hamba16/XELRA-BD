# Archetypes

All signed-in routes share one page header, gutters and spacing through `apps/web/src/archetypes/index.tsx`. Permission-filtered data and route bodies remain in their existing modules.

| Route or surface | Archetype |
| --- | --- |
| inbox, engineering, assets | Home |
| projects and selected project | Workspace |
| documents, people, finance, help, admin | Collection |
| capture, settings and shared form panels | Flow |
| private document preview | Reader |
| unknown route and development style reference | Collection |

The sign-in screen is an authentication entry surface outside the signed-in shell. Residual components are the split mark, charts, command dialog, private-file reader and decision feedback. They retain explicit independent specifications.

The former mobile Settings layout and its duplicate navigation were removed. The shared header remains the single h1 owner. Forms keep their lower-level headings.
