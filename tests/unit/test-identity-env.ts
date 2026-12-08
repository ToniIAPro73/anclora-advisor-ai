import { getAdvisorIdentityConfig, getAdvisorIdentityLogoutUrl, isAncloraIdentityEnabled } from "../../src/lib/auth/identity/env";

const keys = [
  "ANCLORA_IDENTITY_ENABLED",
  "ANCLORA_IDENTITY_ISSUER_URL",
  "ANCLORA_IDENTITY_CLIENT_ID",
  "ANCLORA_IDENTITY_CLIENT_SECRET",
  "ANCLORA_IDENTITY_REDIRECT_URI",
  "ANCLORA_IDENTITY_SESSION_SECRET",
] as const;
const previous = new Map(keys.map((key) => [key, process.env[key]]));

function assert(value: boolean, message: string): void {
  if (!value) throw new Error(`FAIL: ${message}`);
  console.log(`PASS: ${message}`);
}

try {
  for (const key of keys) delete process.env[key];
  assert(!isAncloraIdentityEnabled(), "Identity is disabled unless explicitly enabled");
  let disabledConfigRejected = false;
  try { getAdvisorIdentityConfig(); } catch { disabledConfigRejected = true; }
  assert(disabledConfigRejected, "disabled Identity config fails closed");
  assert(getAdvisorIdentityLogoutUrl() === null, "logout stays local while Identity is disabled");

  Object.assign(process.env, {
    ANCLORA_IDENTITY_ENABLED: "true",
    ANCLORA_IDENTITY_ISSUER_URL: "https://identity.example.test",
    ANCLORA_IDENTITY_CLIENT_ID: "anclora-advisor-ai",
    ANCLORA_IDENTITY_CLIENT_SECRET: "client-secret",
    ANCLORA_IDENTITY_REDIRECT_URI: "https://advisor.example.test/api/auth/anclora-identity/callback",
    ANCLORA_IDENTITY_SESSION_SECRET: "s".repeat(32),
  });
  assert(isAncloraIdentityEnabled(), "Identity activates only with the explicit true flag");
  assert(getAdvisorIdentityLogoutUrl() === "https://identity.example.test/session/end?client_id=anclora-advisor-ai&post_logout_redirect_uri=https%3A%2F%2Fadvisor.example.test%2F", "logout URL returns to the registered Advisor origin");
} finally {
  for (const [key, value] of previous) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}
