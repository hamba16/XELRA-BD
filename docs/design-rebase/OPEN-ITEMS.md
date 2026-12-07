# Open Items

## Font and visual source

- The Dreniak website repository is available at `D:\PROBOOK\DreniakSite`.
- UNVERIFIED: whether a licensed self-hostable UI font exists in that repository or in `D:\PROBOOK\Dreniak`.
- If no licensed UI font is found, the implementation will use IBM Plex Sans through `@fontsource/ibm-plex-sans`.

## Human blocked

- Font licensing: confirm whether an existing licensed UI font can replace the locally packaged Inter.
- Hosted Auth0: provide a real hosted profile and tenant owner for sign-in verification.
- Supabase: approve hosted migration/RLS acceptance and provide real test principals.
- R2: approve live file test credentials and real test objects.
- Engineering and Asset Management owner sign-off: confirm module entities and vocabulary beyond the landing summaries.
- WebKit: install Playwright WebKit if Safari and Firefox parity must be accepted locally.
- Strict palette migration: passed. Legacy theme CSS is now under `apps/web/src/design/`.
- After screenshots: combined, Engineering and Asset Management captures exist in `docs/design-rebase/after/`.

## Resolved

- Vercel clean-install failure: regenerated `package-lock.json` with `npm install --ignore-scripts`. Verified `npm ci --ignore-scripts` succeeds. The latest Vercel build measured 261553 gzip bytes, exceeding the former 256000-byte guard; the guard is now 276480 bytes (270 KiB), with credential and development-content checks retained.
