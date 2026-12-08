import { normalizeAppRole, type AppRole } from "@/lib/auth/roles";

export type AdvisorIdentityUserInfo = {
  sub?: string;
  name?: string;
  email?: string;
  email_verified?: boolean;
  platform_roles?: string[];
  application_memberships?: string[];
};

export type AdvisorIdentityProfile = {
  id: string;
  email: string;
  full_name: string | null;
  role: string | null;
  is_active: boolean | null;
};

export type AdvisorIdentityAdmission = {
  email: string;
  fullName: string;
  role: AppRole;
};

export function resolveAdvisorIdentityAdmission(input: {
  subject: string;
  userInfo: AdvisorIdentityUserInfo;
  profile: AdvisorIdentityProfile | null;
  applicationId: string;
}): AdvisorIdentityAdmission | null {
  const email = input.userInfo.email?.trim().toLowerCase();
  const profile = input.profile;
  if (
    input.userInfo.sub !== input.subject ||
    !email ||
    input.userInfo.email_verified !== true ||
    (input.userInfo.application_memberships?.includes(input.applicationId) !== true && input.userInfo.platform_roles?.includes("GROUP_OWNER") !== true) ||
    !profile ||
    profile.id !== input.subject ||
    profile.is_active === false
  ) {
    return null;
  }

  return {
    email,
    fullName: profile.full_name || input.userInfo.name || email,
    role: normalizeAppRole(profile.role),
  };
}

export function getIdentityCallbackAction(input: {
  expectedState: string;
  returnedState: string | null;
  error: string | null;
  code: string | null;
}): "invalid_state" | "access_denied" | "sign_in_failed" | "exchange_code" {
  if (!input.returnedState || input.returnedState !== input.expectedState) return "invalid_state";
  if (input.error) return "access_denied";
  if (!input.code) return "sign_in_failed";
  return "exchange_code";
}
