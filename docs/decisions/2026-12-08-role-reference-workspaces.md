# Role reference workspaces
Date: 2026-12-08

The user requested that IT Admin inspect sample profiles for every intended role, including roles without an existing account or previous login. This authorises a production reference workspace alongside the separately controlled live View as workflow.

The existing development profile switcher remains development-only under the [Vercel-only decision](2026-12-05-vercel-only.md). Its synthetic auth/data modules are not imported into production. The new role catalogue and RoleExplorer are independent reference components: no backend, auth, live cache, offline queue or private file dependencies. Their role codes are descriptive values, not identity identifiers. Practice tasks remain in component memory and sample documents are generated locally with explicit sample labels.

IT Admin can open reference profiles for protected roles, including directors and finance. This does not loosen protected-account restrictions in live impersonation. Entry is unavailable during an active live View as session. The catalogue is publicly inspectable bundled reference content, so it contains no real identities, account identifiers, object keys or secrets.

No sample people, grants, business records or auth users are inserted into the hosted database. The implementation extends existing checklist, register and financial screens without changing SQL history or claiming missing financial/property lifecycles. [PROFILE_GUIDE.md](../PROFILE_GUIDE.md) describes the user paths; [STATE.md](../STATE.md) records verification and unresolved acceptance.
