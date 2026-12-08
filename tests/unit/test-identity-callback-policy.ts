import { getIdentityCallbackAction, resolveAdvisorIdentityAdmission } from "../../src/lib/auth/identity/callback-policy";

let failures = 0;
function assert(value: boolean, message: string): void {
  if (!value) {
    console.error(`FAIL: ${message}`);
    failures++;
  } else {
    console.log(`PASS: ${message}`);
  }
}

const profile = { id: "identity-sub-1", email: "old@example.test", full_name: "Advisor User", role: "admin", is_active: true };
const userInfo = { sub: "identity-sub-1", email: "USER@example.test", email_verified: true, application_memberships: ["anclora-advisor-ai"] };

assert(getIdentityCallbackAction({ expectedState: "s", returnedState: "s", error: "access_denied", code: null }) === "access_denied", "Identity denial is handled as a sign-in outcome");
assert(getIdentityCallbackAction({ expectedState: "s", returnedState: "bad", error: null, code: "c" }) === "invalid_state", "callback state mismatch fails closed");
assert(getIdentityCallbackAction({ expectedState: "s", returnedState: "s", error: null, code: null }) === "sign_in_failed", "callback without code is handled without exchange");
assert(getIdentityCallbackAction({ expectedState: "s", returnedState: "s", error: null, code: "c" }) === "exchange_code", "valid callback proceeds to code exchange");

const admitted = resolveAdvisorIdentityAdmission({ subject: "identity-sub-1", userInfo, profile, applicationId: "anclora-advisor-ai" });
assert(admitted?.role === "admin", "role comes from the locally provisioned Advisor profile");
assert(admitted?.email === "user@example.test", "session email is normalized from verified Identity userinfo");
assert(resolveAdvisorIdentityAdmission({ subject: "identity-sub-1", userInfo: { ...userInfo, application_memberships: [] }, profile, applicationId: "anclora-advisor-ai" }) === null, "active Identity membership is required");
assert(resolveAdvisorIdentityAdmission({ subject: "identity-sub-1", userInfo: { ...userInfo, application_memberships: [], platform_roles: ["GROUP_OWNER"] }, profile: { ...profile, role: "user" }, applicationId: "anclora-advisor-ai" })?.role === "user", "GROUP_OWNER is an admission exception and does not elevate the local Advisor role");
assert(resolveAdvisorIdentityAdmission({ subject: "identity-sub-1", userInfo: { ...userInfo, email_verified: false }, profile, applicationId: "anclora-advisor-ai" }) === null, "unverified Identity email is rejected");
assert(resolveAdvisorIdentityAdmission({ subject: "identity-sub-1", userInfo: { ...userInfo, sub: "other-sub" }, profile, applicationId: "anclora-advisor-ai" }) === null, "userInfo subject must match the validated token subject");
assert(resolveAdvisorIdentityAdmission({ subject: "identity-sub-1", userInfo, profile: { ...profile, id: "different-id" }, applicationId: "anclora-advisor-ai" }) === null, "profile lookup must match the stable Identity subject");
assert(resolveAdvisorIdentityAdmission({ subject: "identity-sub-1", userInfo, profile: { ...profile, is_active: false }, applicationId: "anclora-advisor-ai" }) === null, "inactive local Advisor profile is rejected");

if (failures) process.exitCode = 1;
