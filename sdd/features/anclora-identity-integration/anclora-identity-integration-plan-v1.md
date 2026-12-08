# Advisor AI — Anclora Identity Integration Plan v1

1. Register Advisor as a direct OIDC client; keep product authorization and roles local, without Identity membership.
2. Add an opt-in Advisor OIDC relying-party flow and signed application session.
3. Use Identity `sub` as the local profile key; create a minimum `user` profile on first access, and reject email collisions rather than linking by email.
4. Use short-lived Neon user JWTs for authenticated database calls; reject Identity mode when the database is not Neon.
5. Route login, logout, session inspection, middleware, and admin authorization through the Identity session when enabled.
6. Document secrets, redirect URIs, role migration, rollback, and the required environment enablement sequence.
7. Validate OIDC login and centralized logout with a persistent QA identity; preserve Impulso's production-disabled flags.
