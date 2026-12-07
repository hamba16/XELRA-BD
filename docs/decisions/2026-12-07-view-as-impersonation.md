# View as impersonation

**Date:** 7 December 2026

## Decision

The `platform_support` role may start a short-lived, read-only View as session for an eligible XELRA person. The existing `it_admin` role and its business-data wall remain unchanged.

- `rbac.real_actor_id()` identifies the authenticated person.
- `rbac.actor_id()` identifies the impersonation target only while a valid, matching session exists.
- Sessions are bound to both the real person and the Supabase Auth `session_id` claim.
- A Supabase access token refresh keeps the same `session_id`; signing out and in again normally creates a fresh session ID.
- Signing out or starting a fresh sign-in therefore ends the impersonation by itself because the stored auth session no longer matches. Server expiry or `end_impersonation()` also ends it.
- Missing or malformed `session_id` claims fail closed: impersonation is never activated and `rbac.actor_id()` returns `rbac.real_actor_id()`.
- View as is read-only. Mutating tables use statement triggers and mutation RPCs remain database-blocked during impersonation.
- Audit events record the real actor in `actor`; the viewed person is in event `detail`.
- The feature switch ships disabled.

## Threat model

- Direct table writes, RPC writes and private-file commits are denied during an active session.
- `platform_support` membership and `impersonation.*` permissions cannot be assigned through application users or the grant UI.
- Central Director and finance roles, plus sensitive payroll, finance, pay and people/HR permission holders, are denied targets.
- External client, contractor and auditor principals remain eligible unless they hold a denied role or sensitive permission.
- A second sign-in session for the same person does not inherit another tab's impersonation session.

## Hosted acceptance before enabling

These steps are manual and were not executed as part of local implementation.

1. Sign in on the hosted app as a `platform_support` user, copy the access token from the browser session, decode its payload and confirm `session_id` is present and is a UUID.
2. Confirm the claim reaches Postgres by running `select current_setting('request.jwt.claims', true)::jsonb->>'session_id'` through an authenticated API call.
3. Rerun hosted RLS acceptance with the new migration included.
4. Only then insert the `platform_support` assignment and flip the `view_as` feature switch for one named development user.

## Operator SQL, not executed

Assignment and enablement are database-operator actions:

```sql
insert into rbac.assignments(person_id,role_code,division)
values ('NAMED-PERSON-UUID','platform_support','COR')
on conflict do nothing;

update rbac.feature_switches
set enabled=true
where key='view_as';
```

## Remaining boundary

Hosted acceptance, real JWT claim verification and production identity provisioning remain undone. Docker/local Supabase are outside this implementation verification boundary.
