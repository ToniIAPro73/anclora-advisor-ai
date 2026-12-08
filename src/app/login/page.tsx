import { cookies } from "next/headers";
import Image from "next/image";
import { LoginPreferences } from "@/components/auth/LoginPreferences";
import { normalizeNextPath } from "@/lib/auth/identity/next-path";
import { resolveLocale } from "@/lib/i18n/messages";

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = normalizeNextPath(params.next, "/dashboard/chat");
  const loginUrl = `/api/auth/anclora-identity/login?next=${encodeURIComponent(nextPath)}`;
  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get("anclora.locale")?.value);
  const errorMessage = params.error === "identity_access_denied"
    ? locale === "es"
      ? "No se pudo completar el acceso a Advisor AI. Contacta con el equipo de Anclora."
      : "Advisor AI sign-in could not be completed. Contact the Anclora team."
    : params.error === "identity_signin_failed"
      ? locale === "es"
        ? "No se pudo completar el acceso con Anclora Identity. Vuelve a intentarlo."
        : "Sign in with Anclora Identity could not be completed. Please try again."
      : null;

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <LoginPreferences />
      <section className="login-card-elevation flex min-h-[560px] w-full max-w-[460px] flex-col justify-center rounded-3xl border px-6 py-8 shadow-2xl sm:px-8" style={{ background: "var(--advisor-panel)", borderColor: "var(--advisor-border)" }}>
        <Image src="/brand/anclora-advisor-ai.webp" alt="" width={50} height={50} priority className="mx-auto mb-2 h-[50px] w-[50px] object-contain" />
        <div className="mx-auto mb-1.5 h-px w-[50px] bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" aria-hidden="true" />
        <h1 className="text-center text-sm font-bold leading-5" style={{ color: "var(--text-primary)" }}>Anclora Advisor AI</h1>
        <p className="mt-4 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
          {locale === "es" ? "Acceso seguro para el equipo autorizado." : "Secure access for the authorized team."}
        </p>
        {errorMessage && <p role="alert" className="mt-5 rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "var(--advisor-border-strong)", color: "var(--text-primary)" }}>{errorMessage}</p>}
        <a href={loginUrl} className="mt-8 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-slate-950 transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: "#FBBF24" }}>
          <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          {locale === "es" ? "Continuar con Anclora Identity" : "Continue with Anclora Identity"}
        </a>
        <p className="mt-4 text-center text-xs" style={{ color: "var(--text-muted)" }}>
          {locale === "es" ? "Autenticación segura por Anclora Identity" : "Secure authentication by Anclora Identity"}
        </p>
      </section>
    </main>
  );
}

