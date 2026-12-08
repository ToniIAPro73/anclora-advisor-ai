# Advisor AI — Anclora Identity Integration v1

## Status

Development implementation; not enabled in any deployed environment.

## Goal

Move Advisor AI sign-in and its `admin | partner | user` authorization source from Supabase Auth / `public.users.role` to Anclora Identity, while preserving Advisor's existing user IDs and user-owned records.

## Scope

- Register Advisor AI as a direct OIDC relying party (D-2026-0067 Pattern A); no Identity application membership is required.
- Use Authorization Code + PKCE, `openid-client`, state/verifier cookies, and an app-owned HTTP-only session.
- Keep Advisor business roles local in `public.users.role`; Identity supplies only the stable subject and verified email.
- Provision a first local `users` row with minimum role `user` when no row exists for the Identity subject. Reject email collisions with a different local subject; never link accounts by email alone or remap business ownership rows.
- Issue a short-lived Neon `authenticated` JWT for existing user-scoped database access using the linked Advisor row ID as `sub`.
- Keep existing Supabase Auth behavior behind the disabled-by-default migration flag. Identity mode must fail closed unless the database provider is Neon.
- Supabase Storage and database-provider migration are separate concerns; this feature does not delete Supabase data or apply migrations to production.

## Authorization mapping

Verified OIDC authentication is the access method. The local Advisor profile is the authorization record: its stable subject must match Identity `sub`, it must be active, and its local role is normalized against `admin | partner | user`. A new profile receives only `user`. Identity application membership and platform roles do not grant or deny Advisor access.

## Acceptance criteria

1. Disabled flag preserves the legacy login flow.
2. Enabled flow redirects to Identity; callback validates issuer/client/state/PKCE and verified email.
3. Callback accepts verified Identity users without an Advisor membership and rejects invalid state, subject mismatch, unverified email, inactive profile, or email collision.
4. Existing Advisor `users.id` is retained and used as Neon JWT `sub`, so records and RLS ownership remain intact.
5. Admin UI/API authorization reads the Identity session role, not `public.users.role`.
6. Logout clears the Advisor session and the next login requires an explicit Identity login prompt.
7. No production environment or database is modified by implementation.

## Operational prerequisites

- Identity deployment must have the Advisor OIDC client and exact redirect/logout URIs configured.
- Advisor development environment must set matching server/public feature flags and OIDC client configuration.
- Neon must trust the configured Advisor JWT signing key and issuer for `authenticated` user JWTs.
- Privileged Advisor roles remain locally provisioned and are never inferred from Identity platform roles.
