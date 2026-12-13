import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAdvisorIdentityConfig, isAncloraIdentityEnabled } from "@/lib/auth/identity/env";
import { resolveLocale } from "@/lib/i18n/messages";

export async function GET() {
  if (!isAncloraIdentityEnabled()) {
    return NextResponse.json({ error: "ANCLORA_IDENTITY_DISABLED" }, { status: 404 });
  }

  const { issuerUrl, clientId } = getAdvisorIdentityConfig();
  const url = new URL(`/register/${encodeURIComponent(clientId)}`, issuerUrl);
  const cookieStore = await cookies();
  url.searchParams.set("ui_locales", resolveLocale(cookieStore.get("anclora.locale")?.value));
  return NextResponse.redirect(url);
}
