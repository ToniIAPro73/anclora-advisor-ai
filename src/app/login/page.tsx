import { cookies } from "next/headers";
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
      ? "Tu identidad no tiene acceso activo a Advisor AI. Solicita o completa la aprobación con el equipo administrador."
      : "Your identity does not have active access to Advisor AI. Request or complete approval with the administrator."
    : params.error === "identity_signin_failed"
      ? locale === "es"
        ? "No se pudo completar el acceso con Anclora Identity. Vuelve a intentarlo."
        : "Sign in with Anclora Identity could not be completed. Please try again."
      : null;

  return (
    <main className="relative flex min-h-screen items-center justify-center px-6 py-12">
      <LoginPreferences />
      <section className="login-card-elevation w-full max-w-md rounded-3xl border p-8 shadow-2xl sm:p-10" style={{ background: "var(--advisor-panel)", borderColor: "var(--advisor-border)" }}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--advisor-accent)" }}>Anclora</p>
        <h1 className="mt-3 text-3xl font-semibold" style={{ color: "var(--text-primary)" }}>Advisor AI</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          {locale === "es" ? "Acceso seguro para el equipo autorizado." : "Secure access for the authorized team."}
        </p>
        {errorMessage && <p role="alert" className="mt-6 rounded-xl border px-4 py-3 text-sm" style={{ borderColor: "var(--advisor-border-strong)", color: "var(--text-primary)" }}>{errorMessage}</p>}
        <a href={loginUrl} className="mt-8 flex min-h-12 items-center justify-center gap-3 rounded-xl px-5 py-3 text-sm font-semibold text-slate-950 transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: "#D4AF37" }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3 19 6v5c0 4.5-2.9 8-7 10-4.1-2-7-5.5-7-10V6l7-3Z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          {locale === "es" ? "Continuar con Anclora Identity" : "Continue with Anclora Identity"}
        </a>
        <p className="mt-5 text-center text-xs" style={{ color: "var(--text-muted)" }}>
          {locale === "es" ? "Autenticación segura por Anclora Identity" : "Secure authentication by Anclora Identity"}
        </p>
      </section>
    </main>
  );
}

