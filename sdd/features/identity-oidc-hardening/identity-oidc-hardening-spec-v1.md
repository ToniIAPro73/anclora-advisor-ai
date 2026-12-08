# Anclora Identity OIDC hardening — specification v1

## Context

Advisor AI is an internal application whose access is approved through Anclora Identity. Under D-2026-0067 it follows pattern B (Nexus approval), with an active Advisor membership and a locally provisioned active user profile required before a session is issued.

## Scope

- Make the OIDC authorization code flow validate state, PKCE, and nonce and obtain verified identity attributes from userinfo.
- Treat Identity authorization denials as a recoverable sign-in outcome rather than an opaque HTTP 400.
- Bind the Advisor profile by the stable Identity subject, and derive application roles from the local Advisor profile.
- End both the local session and the Identity session using the registered RP logout return URI.
- Keep dashboard/API authorization and all Advisor features intact.

## Acceptance criteria

1. A request to a protected dashboard without a local session redirects to `/login`; no session or external error response is misreported as an OIDC protocol 400.
2. The callback rejects invalid/expired state, PKCE or nonce; it does not create a session when Identity returns an error, the email is unverified, membership is missing, or the local user is inactive/unprovisioned.
3. An admitted user is looked up only by Identity `sub`; verified email is not used to link accounts. The Advisor profile supplies the role.
4. Successful sign-in establishes the existing secure, HTTP-only local cookie and returns the user to the normalized local path.
5. Logout clears the local cookie and redirects through Identity RP-initiated logout to a registered Advisor origin.
6. Tests cover unauthenticated access, successful callback, OIDC denial, invalid state/nonce, missing membership, and logout URL/cookie behavior. Type-check and production build pass.
