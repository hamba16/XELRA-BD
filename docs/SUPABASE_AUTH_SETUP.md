# Supabase Auth setup

Supabase Auth is the only supported application sign-in system. The SPA exposes only passwordless email sign-in links through Supabase Auth. There is no Auth0, Microsoft/Entra login, social provider, phone login, password form, or public sign-up flow.

## Provider and redirect configuration

Disable all external identity providers in Supabase Auth. Keep email authentication enabled, disable public sign-up, and provision users by invitation through authorized Supabase administration. The SPA calls `signInWithOtp` with account creation disabled and redirects only to the application root. Configure and test the approved Supabase Auth email delivery method before sending invitations.

The local Supabase config permits `http://127.0.0.1:3000/`; production Terraform permits the configured application root. Never add wildcard or unreviewed redirect origins. Supabase service keys must not be put in Vite variables.

Production builds require `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_FILES_ORIGIN`. Authentication sessions are stored in the browser tab and refreshed by the Supabase SDK. The Microsoft Graph notification sender and the Worker’s caller-JWT checks are separate service operations, not user sign-in methods.

## Identity and access

`auth.uid()` is the Supabase Auth user UUID. `rbac.supabase_identities` binds that exact UUID to one existing `org.people` UUID; the mapping is protected from browser roles and must be written only by an authorized database administrator after verifying the account. The forward-only Supabase-only migration removes legacy external-identity mappings and rejects non-Supabase JWT issuers. It preserves exact UUID matches for existing native Supabase users.

Do not infer identity or permissions from email address, user-editable metadata, display name, phone number, or client-selected UUID. An authenticated user without an approved mapping and active XELRA profile receives no business access. Use one identity per person; shared accounts defeat audit attribution.

The Legal Consultant role and matter-scoped review workflow are not implemented. Do not substitute a broad Auditor, Director, Staff or IT role. No real identities, account invites, role assignments, or Supabase Auth settings are created by local code or migrations.

The local development profile switcher remains synthetic and does not sign in to Supabase or access live records. Never place real names, emails, phone numbers, or credentials in its config or fixtures.

## Verification

Run `npm run typecheck`, `npm test`, `npm run build`, `npm run test:browser` and `npm run infra:check`. Native migration tests cover mapped and unmapped Supabase Auth identities and reject a non-Supabase issuer, but do not validate hosted Auth settings or real email delivery. Before release, verify invitation-only email-link sign-in, session refresh/sign-out, identity mapping, current-role revocation, private files and unknown-path 404s.
