# Supabase Auth only

**Date:** 7 December 2026
**Scope:** application user authentication and identity mapping

## Decision

- Supabase Auth is the only application user-authentication system.
- The SPA supports invite-only email-and-password sign-in through Supabase Auth.
- Users set an initial password or recover a forgotten password through Supabase Auth recovery emails; recovery links return to the application to choose a password and are not passwordless sign-in.
- Signed-in users can request the same recovery link from Profile settings.
- Auth0, Microsoft/Entra sign-in, social/OAuth providers, phone sign-in, and public sign-up are not supported.
- Passwords are user-chosen and Supabase enforces the configured 12-character minimum. The application does not generate or expose passwords.
- Each person must use an individually attributable account. Shared logins are not allowed.
- Supabase Auth user UUIDs must map explicitly to existing XELRA people before any business access is granted. Unmapped and non-Supabase JWTs are denied by the database identity function.
- Local development profiles remain anonymous synthetic fixtures and must not contain real identities or credentials.

This decision supersedes the older authentication recommendation in the supplied blueprint. The source blueprint is retained unchanged as historical product input; active implementation and operations documentation follow this decision.

Microsoft Graph app-only mail delivery and the Worker’s caller-token verification are separate service-to-service/security functions, not user sign-in providers. They remain subject to their own least-privilege controls.

## Provisioning boundary

Local repository changes do not create hosted users, invites, profiles, role assignments, or Supabase Auth settings. Those require authorized Supabase administration, individual identity verification, and approved least-privilege roles. Existing or invited users can request password recovery from the app; an unknown email receives no account and no special response. The development profile switcher must not be used to simulate named real users.
