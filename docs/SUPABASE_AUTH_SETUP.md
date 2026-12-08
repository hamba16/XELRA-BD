# Supabase Auth setup

Supabase Auth is the only supported application sign-in system. The SPA uses invite-only email-and-password sign-in. There is no Auth0, Microsoft/Entra login, social provider, phone login, or public sign-up flow.

## Provider and redirect configuration

Disable all external identity providers in Supabase Auth. Keep email authentication enabled, disable public sign-up, and provision users by invitation through authorized Supabase administration. The SPA calls `signInWithPassword`; it never creates accounts. Users who have not set a password, or need to replace one, use **Set or reset password** on the sign-in screen. This sends a Supabase password-recovery email; the recovery link returns to the application root, where the user chooses a password. Recovery links are not a passwordless sign-in method.

The application requires passwords of at least 12 characters; configure and verify the matching hosted Supabase Auth policy. Configure and test the approved Supabase Auth email delivery method before inviting users or sending password-recovery messages. Recovery redirects must remain on the configured application root; never add wildcard or unreviewed redirect origins. Supabase service keys must not be put in Vite variables.

Production builds require `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_FILES_ORIGIN`. Authentication sessions are stored in the browser tab and refreshed by the Supabase SDK. The Microsoft Graph notification sender and the Worker’s caller-JWT checks are separate service operations, not user sign-in methods.

## First password setup and recovery

For each current person, an authorized administrator must first verify that the Supabase Auth account exists and is mapped to the correct XELRA person. The person can enter their account email on the sign-in screen and select **Set or reset password**. Already signed-in users can request the same recovery email in **Settings → Profile**. The app deliberately shows the same confirmation for unknown and invited email addresses; do not reveal whether an account exists. Users choose their own password through Supabase's recovery flow; the app does not generate or disclose passwords.

Public sign-up stays disabled. A person without an existing Auth account must be invited by an authorized administrator; a password-reset request does not provision an account, identity mapping, role, or profile. Hosted invites, mail delivery, and account/profile mapping require Supabase administration and are not performed by this repository change.

## Identity and access

`auth.uid()` is the Supabase Auth user UUID. `rbac.supabase_identities` binds that exact UUID to one existing `org.people` UUID; the mapping is protected from browser roles and must be written only by an authorized database administrator after verifying the account. The forward-only Supabase-only migration removes legacy external-identity mappings and rejects non-Supabase JWT issuers. It preserves exact UUID matches for existing native Supabase users.

Do not infer identity or permissions from email address, user-editable metadata, display name, phone number, or client-selected UUID. An authenticated user without an approved mapping and active XELRA profile receives no business access. Use one identity per person; shared accounts defeat audit attribution.

The Legal Consultant role and matter-scoped review workflow are not implemented. Do not substitute a broad Auditor, Director, Staff or IT role. No real identities, account invites, role assignments, or Supabase Auth settings are created by local code or migrations.

The local development profile switcher remains synthetic and does not sign in to Supabase or access live records. Never place real names, emails, phone numbers, or credentials in its config or fixtures.

## Verification

Run `npm run typecheck`, `npm test`, `npm run build`, `npm run test:browser` and `npm run infra:check`. Native migration tests cover mapped and unmapped Supabase Auth identities and reject a non-Supabase issuer, but do not validate hosted Auth settings or real email delivery. Before release, verify password sign-in, password recovery and update, session refresh/sign-out, identity mapping, current-role revocation, private files and unknown-path 404s.
