# Verification tasks

1. Validate direct OIDC profile creation and email collision handling.
2. Run the two-account browser check against the configured QA deployment.
3. Check account recovery, independent permissions, conversation ownership, and central logout.

## Local evidence, 2026-12-13

- Chromium with separate browser contexts, the local Identity issuer, PostgreSQL 18 and PostgREST with the Advisor conversation and message RLS policies.
- Verified direct enrollment for two synthetic accounts with separate email links and passwords. Both received verified identities without app memberships and local Advisor roles of user.
- Both made private conversations. Lists, individual reads, updates and admin access respected ownership and role. A signed-out context lost its Advisor and Identity session cookies while the second retained access.
- Identity recovery accepted one redemption. Link replay and the previous password were rejected. The new password signed in successfully.
- Email used a local synthetic transport. Production delivery and intended persistent QA credentials are pending live verification.
