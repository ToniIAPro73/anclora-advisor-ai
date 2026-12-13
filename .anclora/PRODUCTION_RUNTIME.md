# Canonical user review and release protocol — workspace policy v2.2

Finished and validated work has standing authorization (D-2026-0066): commit, push `development`, wait for CI, promote through `.github/workflows/promote.yml` (`development` -> `staging` -> `production` -> `main`, fast-forward only) and verify the effective deployment. The owner's express restrictions and this repository's own steps in this manifest prevail.

# Anclora Advisor Ai — Production Runtime Manifest

PRODUCTION_RUNTIME_MANIFEST_VERSION=2.0
PROMOTION_REPORT=SINGLE_SUMMARY_AT_END
PROMOTION_PARALLEL_ACROSS_REPOS=true
PROMOTION_MULTI_REPO_SCOPE_ALLOWED=true
PROMOTION_DISPATCH_FULL_CHAIN_ONCE=true
PROMOTION_STOP_ON_GATE_FAILURE=true
PROMOTION_REQUIRES_PRE_STEP_GATES=true
PROMOTION_MECHANISM=.github/workflows/promote.yml
PROMOTION_AUTHORIZATION=STANDING
PROMOTION_FLOW=development->staging->production->main
PROMOTION_SUPPORTED=true
SECRET_COMMIT_FORBIDDEN=true
SECRET_OUTPUT_FORBIDDEN=true
PROMOTION_FORCE_PUSH_ALLOWED=false
TEST_EXECUTION_POLICY=BATCHED
STOP_WHEN_SUFFICIENT_EVIDENCE=true
CAVEMAN_GRANULARITY=TASK
CAVEMAN_MODE_DEFAULT=AUTO
TOKEN_ECONOMY_POLICY=ADAPTIVE
QA_MODE_DEFAULT=AUTO
DEVELOPMENT_VALIDATION_REQUIRED=true
PUSH_TARGET=origin/development
FEATURE_BRANCHES=DISALLOWED
DEFAULT_BRANCH=development
WORKING_BRANCH=development
ANCLORA_FLOW_CONTRACT_VERSION=2.0
ANCLORA_FLOW_VERSION=1
PROMOTION_REQUIRED_CHECKS=quality,e2e-ui
PROMOTION_AUTHORIZED_CHECK_APPS=github-actions
RUNTIME_CONTRACT_AUTHORITY=CANONICAL
STATUS=PRODUCTION_RUNTIME_CONFIRMED
LOCAL_RUNTIME_MODEL=PRODUCTION_BACKED
DO_NOT_CREATE_DEVELOPMENT_DATABASE=true

Runtime, environment, database, migration, QA and Git rules declared in this
manifest override generic agent defaults or home-directory agent policies.

<!-- ANCLORA-AOS-RUNTIME:START -->
## 0. Runtime Semantics (generated from declared facts; UNKNOWN = not verifiable)

```text
SOURCE_BRANCH=development
EXECUTION_LOCATION=LOCAL
DEPLOYMENT_PROVIDER=Vercel
PREVIEW_REQUIRED=false
DOCKER_ROLE=NOT_USED
```
<!-- ANCLORA-AOS-RUNTIME:END -->

## 1. Application Identity

APPLICATION_NAME=Anclora Advisor Ai
REPOSITORY=anclora-advisor-ai
APPLICATION_TYPE=fullstack
FRAMEWORK=Next.js

## 2. Runtime Topology

FRONTEND_PROVIDER=Vercel
BACKEND_PROVIDER=Vercel Serverless Functions
PRODUCTION_DOMAIN=advisor-ai.anclora.com
PRODUCTION_DEPLOYMENT_PROVIDER=Vercel
VERCEL_PROJECT_NAME=ancloraadvisor_ai
VERCEL_PROJECT_ID=prj_8v1G8WT9StrMFAZ0fM7vxRLdln68
REDUNDANT_VERCEL_PROJECT=anclora-advisor-ai (prj_qR8GkcRVzZGxnfF7n7nHrBATtNLS): dependencies ruled out 2026-12-13 (test-only traffic, cron never executed and had no secret, Blob store empty, no required checks); deletion pending owner confirmation

```text
Browser / Client
   ↓
Vercel Frontend (Next.js)
   ↓
Backend Services
   ├── Database: Neon PostgreSQL (Neon Data API)
   ├── Authentication: Anclora Identity (OIDC)
   ├── Object storage: Vercel Blob
   └── External Integrations
```

## 3. Production Database Contract

DATABASE_PROVIDER=Neon PostgreSQL
DATABASE_TARGET_PROVIDER=Neon PostgreSQL
DATABASE_CUTOVER_STATUS=Neon is the sole application database provider
DATABASE_SCOPE=production
LOCAL_DATABASE_SCOPE=production

Local development intentionally connects to the Production database.
This is the Anclora operating model.
Do not create or switch to a Development, Preview, Staging, ephemeral,
local or alternate database unless Toni explicitly requests it.

## 4. Database Migration Contract

MIGRATION_SYSTEM=Neon PostgreSQL
MIGRATION_STRATEGY=Reviewed SQL applied to Neon
MIGRATION_DIRECTORY=./neon/migrations
MIGRATION_GATE_ADOPTED=false
MIGRATION_RUNNER=Reviewed Neon SQL workflow

The Neon migration and runtime evidence are tracked in
[`sdd/features/neon-runtime-cutover/`](../sdd/features/neon-runtime-cutover/).

All schema migrations apply strictly against the designated production database.
Destructive drops or resets are strictly prohibited without authorization.

## 5. Storage Contract

STORAGE_PROVIDER=Vercel Blob
STORAGE_SCOPE=production

Local development utilizes production storage buckets/services according to the production-backed model.

## 6. Authentication Contract

AUTH_PROVIDER=Anclora Identity (OIDC)
AUTH_LOGIN_SURFACE=single branded "Continue with Anclora Identity" entry with compact theme and locale cycle buttons
AUTH_CUTOVER_STATUS=Anclora Identity is the sole authentication provider
AUTH_ADMISSION_PATTERN=A (D-2026-0067)
AUTH_SIGNUP_POLICY=Verified email; product /signup delegates to the Advisor client registration flag in Identity
AUTH_AUTHORIZATION=Local profile keyed by verified Identity subject; initial role user
AUTH_SCOPE=production

## 7. External Services & Integrations

EXTERNAL_SERVICES=Vercel API, Production Database, Email/Notifications

## 8. Environment Files & Loading Order

ENV_FILES=.env.local (mode 0600), .env.production.local (fallback)
All local secret variables point to production services. Never commit .env files containing credentials.

## 9. Local vs Production Model

LOCAL_RUNTIME_MODEL=PRODUCTION_BACKED
DO_NOT_CREATE_DEVELOPMENT_DATABASE=true

Runtime, environment, database, migration, QA and Git rules declared in this
manifest override generic agent defaults or home-directory agent policies.

## QA Contract

QA_POLICY=WORKSPACE_PROPORTIONAL
FAST_TARGETED_TESTING_POLICY=MINIMUM_SUFFICIENT_SET
FAST_FULL_TEST_SUITE_ALLOWED=false
FULL_GATES_AFTER_EVERY_EDIT=false
REPEAT_UNCHANGED_SUCCESSFUL_GATES=false
VISUAL_QA_EXECUTION=BY_QA_MODE

QA_MINIMUM_FOR_DATABASE_MIGRATION=FULL
QA_MINIMUM_FOR_AUTH=FULL
QA_MINIMUM_FOR_RELEASE_PROMOTION=FULL

QA_AUTH_MODEL=DEDICATED_USER
QA_IS_DEDICATED=true
QA_IS_REAL_USER=false
REAL_USER_AS_QA_ALLOWED=false
QA_SCOPE=dedicated-user-owned-records
QA_REUSE=true
QA_CREATE_IF_MISSING=true
QA_DELETE_AFTER_TEST=false
QA_CREATION_CONFIRMATION_REQUIRED=false
QA_PERSISTENT_IDENTITY=tonipmi.test+advisor-a@gmail.com
QA_SECONDARY_IDENTITY=tonipmi.test+advisor-b@gmail.com
QA_IDENTITY_STATUS=Both accounts enrolled via real mailbox and validated in production on advisor-ai.anclora.com (2026-12-13, SHA d2391aa): separate subjects, ordinary roles, private conversations, cross-access 404, independent logout; credentials in ~/.config/anclora/qa-advisor-identity.env (0600, Lenovo)
QA_IDENTITY_QA_RUNBOOK=anclora-identity/docs/identity/ANCLORA_APPLICATION_QA_MATRIX.md
QA_DATA_ISOLATION_MODEL=USER_OWNED_RECORDS
QA_WRITE_SCOPE=authenticated QA user records only; never query or mutate another owner's records

For dedicated human QA: Use designated production test identity. Never use Toni's personal account or operational admins as QA accounts. Never delete test account after testing.

## 11. Git Branch & Operational Policy

<!-- ANCLORA-AOS:START -->
ANCLORA_AOS_AUTHORITY=anclora-governance
Canonical rules: [AOS Adoption Standard](../../anclora-governance/standards/AOS_ADOPTION_STANDARD.md). Repository-specific facts remain in this repository's `.anclora/` contracts.
<!-- ANCLORA-AOS:END -->
