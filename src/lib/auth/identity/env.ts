export const ADVISOR_IDENTITY_APPLICATION_ID = "anclora-advisor-ai";

export interface AdvisorIdentityConfig {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  sessionSecret: string;
}

export function isAncloraIdentityEnabled(): boolean {
  return process.env.ANCLORA_IDENTITY_ENABLED?.trim().toLowerCase() === "true";
}

export function getAdvisorIdentityConfig(): AdvisorIdentityConfig {
  if (!isAncloraIdentityEnabled()) throw new Error("Anclora Identity integration is disabled");
  const config: AdvisorIdentityConfig = {
    issuerUrl: process.env.ANCLORA_IDENTITY_ISSUER_URL?.trim() ?? "",
    clientId: process.env.ANCLORA_IDENTITY_CLIENT_ID?.trim() ?? ADVISOR_IDENTITY_APPLICATION_ID,
    clientSecret: process.env.ANCLORA_IDENTITY_CLIENT_SECRET?.trim() ?? "",
    redirectUri: process.env.ANCLORA_IDENTITY_REDIRECT_URI?.trim() ?? "",
    sessionSecret: process.env.ANCLORA_IDENTITY_SESSION_SECRET?.trim() ?? "",
  };
  const missing = Object.entries(config).filter(([, value]) => !value).map(([key]) => key);
  if (missing.length) throw new Error(`Missing required Anclora Identity settings: ${missing.join(", ")}`);
  if (config.sessionSecret.length < 32) throw new Error("ANCLORA_IDENTITY_SESSION_SECRET must contain at least 32 characters");
  if (!new URL(config.issuerUrl).protocol.startsWith("https") && process.env.NODE_ENV === "production") {
    throw new Error("Anclora Identity issuer must use HTTPS in production");
  }
  return config;
}

export function getAdvisorIdentityLogoutUrl(): string | null {
  if (!isAncloraIdentityEnabled()) return null;
  const config = getAdvisorIdentityConfig();
  const logoutUrl = new URL("/session/end", config.issuerUrl);
  logoutUrl.searchParams.set("client_id", config.clientId);
  logoutUrl.searchParams.set("post_logout_redirect_uri", new URL("/", config.redirectUri).toString());
  return logoutUrl.toString();
}
