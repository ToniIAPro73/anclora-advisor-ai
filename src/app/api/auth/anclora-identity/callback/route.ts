import { NextResponse } from "next/server";
import { createNeonServiceClient } from "@/lib/neon/server-admin";
import { getDatabaseProvider } from "@/lib/env";
import { createAdvisorIdentitySession } from "@/lib/auth/identity/session";
import { getAdvisorIdentityConfig, isAncloraIdentityEnabled } from "@/lib/auth/identity/env";
import { consumeAdvisorOidcState } from "@/lib/auth/identity/session";
import { getAdvisorIdentityOidcConfig, identityOidc } from "@/lib/auth/identity/oidc-client";
import { normalizeNextPath } from "@/lib/auth/identity/next-path";
import { getIdentityCallbackAction, resolveAdvisorIdentityAdmission, type AdvisorIdentityUserInfo } from "@/lib/auth/identity/callback-policy";

export const runtime = "nodejs";

type IdentityClaims = {
  sub?: string;
};

const APP_ID = "anclora-advisor-ai";

function redirectToLogin(request: Request, error: "identity_access_denied" | "identity_signin_failed", next?: string) {
  const url = new URL("/login", request.url);
  url.searchParams.set("error", error);
  if (next) url.searchParams.set("next", normalizeNextPath(next));
  return NextResponse.redirect(url);
}

export async function GET(request: Request) {
  if (!isAncloraIdentityEnabled()) return NextResponse.json({ error: "ANCLORA_IDENTITY_DISABLED" }, { status: 404 });
  const state = await consumeAdvisorOidcState();
  if (!state) return NextResponse.json({ error: "INVALID_OIDC_STATE" }, { status: 400 });
  if (getDatabaseProvider() !== "neon") return NextResponse.json({ error: "IDENTITY_REQUIRES_NEON_DATABASE" }, { status: 503 });

  const responseUrl = new URL(request.url);
  const callbackAction = getIdentityCallbackAction({
    expectedState: state.state,
    returnedState: responseUrl.searchParams.get("state"),
    error: responseUrl.searchParams.get("error"),
    code: responseUrl.searchParams.get("code"),
  });
  if (callbackAction === "invalid_state") {
    return NextResponse.json({ error: "INVALID_OIDC_STATE" }, { status: 400 });
  }
  if (callbackAction === "access_denied") {
    return redirectToLogin(request, "identity_access_denied", state.next);
  }
  if (callbackAction === "sign_in_failed") {
    return redirectToLogin(request, "identity_signin_failed", state.next);
  }

  const { redirectUri } = getAdvisorIdentityConfig();
  const oidc = await getAdvisorIdentityOidcConfig();
  const callbackUrl = new URL(redirectUri);
  responseUrl.searchParams.forEach((value, key) => callbackUrl.searchParams.set(key, value));

  let claims: IdentityClaims;
  let userInfo: AdvisorIdentityUserInfo;
  try {
    const tokens = await identityOidc.authorizationCodeGrant(oidc, callbackUrl, {
      pkceCodeVerifier: state.codeVerifier,
      expectedState: state.state,
      expectedNonce: state.nonce,
    });
    claims = tokens.claims() as IdentityClaims;
    if (!claims.sub || typeof tokens.access_token !== "string") {
      return redirectToLogin(request, "identity_signin_failed", state.next);
    }
    userInfo = await identityOidc.fetchUserInfo(oidc, tokens.access_token, claims.sub) as AdvisorIdentityUserInfo;
  } catch {
    return redirectToLogin(request, "identity_signin_failed", state.next);
  }

  if (
    userInfo.sub !== claims.sub ||
    !userInfo.email?.trim() ||
    userInfo.email_verified !== true ||
    (userInfo.application_memberships?.includes(APP_ID) !== true && userInfo.platform_roles?.includes("GROUP_OWNER") !== true)
  ) {
    return redirectToLogin(request, "identity_access_denied", state.next);
  }

  try {
    // Advisor records use the stable Identity subject as their primary key.
    const database = createNeonServiceClient();
    const { data: profile, error } = await database
      .from("users")
      .select("id,email,full_name,role,is_active")
      .eq("id", claims.sub)
      .maybeSingle<{ id: string; email: string; full_name: string | null; role: string | null; is_active: boolean | null }>();
    if (error) throw new Error("Unable to load the Advisor profile");
    if (!profile || profile.is_active === false) {
      return redirectToLogin(request, "identity_access_denied", state.next);
    }

    const admission = resolveAdvisorIdentityAdmission({ subject: claims.sub!, userInfo, profile, applicationId: APP_ID });
    if (!admission) return NextResponse.json({ error: "ADVISOR_ACCESS_DENIED" }, { status: 403 });

    await createAdvisorIdentitySession({
      sub: claims.sub,
      userId: profile.id,
      email: admission.email,
      fullName: admission.fullName,
      role: admission.role,
    });
    return NextResponse.redirect(new URL(normalizeNextPath(state.next), request.url));
  } catch (error) {
    console.error("Advisor Identity callback could not create an app session", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "ADVISOR_IDENTITY_SESSION_UNAVAILABLE" }, { status: 503 });
  }
}
