# Blueprint implementation mapping
Date: 2026-12-08

Both blueprint files remain unchanged. Module-level current boundaries are generated from the registry in [IMPLEMENTATION.md](IMPLEMENTATION.md). Hosted and local verification are separated in [STATE.md](STATE.md).

| Area | Current implementation | Remaining acceptance |
|---|---|---|
| Frontend | Static Vite/React, Crossing families and synthetic local profile support | Browser, physical-device and owner acceptance |
| Identity | Supabase invite/password recovery and RLS identity mapping | Hosted session acceptance |
| Approvals | Scoped transactional decisions, withdrawal and audit chain | Owner workflow acceptance |
| Documents | Controlled portal and private byte delivery | Hosted R2 and advisor checks |
| People/projects/finance | Partial workflow modules and registers | Full blueprint lifecycle and statutory/provider acceptance |
| Operations | Disabled-by-default jobs, alert and backup scripts | Accepted backup and alert evidence |
| View as | Off-by-default read-only platform-support feature | Hosted JWT/RLS acceptance |

Blueprint-named paths below are planned artifacts; they are not claimed to exist. Equivalent executable checks may use different filenames.

| Artifact | Status |
|---|---|
| docs/crawler-mitigation-2026-11-19.md | planned |
| tests/dev-token.test.ts | planned |
| tests/offline-queue.test.ts | planned |
| tests/quiet-time.test.ts | planned |
| tests/rls.test.mjs | planned |
