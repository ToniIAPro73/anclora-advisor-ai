import { cookies } from "next/headers";
import Image from "next/image";
import { LoginPreferences } from "@/components/auth/LoginPreferences";
import { StatusFlag } from "@/components/auth/StatusFlag";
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
    <main className="identity-login-screen auth-screen relative flex min-h-[100dvh] items-center justify-center px-4 pb-4 pt-16 min-[1024px]:pt-4">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="identity-login-glow identity-login-glow-one" />
        <div className="identity-login-glow identity-login-glow-two" />
        <div className="identity-login-glow identity-login-glow-three" />
      </div>
      <LoginPreferences />
      <div className="relative w-full max-w-[460px]">
        <section className="identity-login-card flex min-h-[560px] w-full flex-col justify-center gap-0 rounded-3xl py-0 backdrop-blur-xl transition-[transform,box-shadow] duration-300 ease-out hover:scale-[1.018]">
          <header className="block px-6 pb-3 pt-5 text-center">
            <Image src="/brand/anclora-advisor-ai.webp" alt="" width={50} height={50} priority className="mx-auto mb-2 h-[50px] w-[50px] object-contain" />
            <div className="identity-login-divider mx-auto mb-1.5 h-px w-[50px] bg-gradient-to-r from-transparent to-transparent" aria-hidden="true" />
            <h1 className="text-sm font-bold leading-5 text-gray-900 dark:text-white">Anclora Advisor AI</h1>
          </header>
          <div className="px-6 pb-6 pt-0">
            <div className="space-y-4 pt-3">
              <div className="ac-status-flag-anchor">
              <a href={loginUrl} className="identity-login-action flex h-12 w-full items-center justify-center rounded-2xl px-10 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                <svg aria-hidden="true" className="mr-2 h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                {locale === "es" ? "Continuar con Anclora Identity" : "Continue with Anclora Identity"}
              </a>
              {errorMessage && <StatusFlag testId="identity-flag" title={locale === "es" ? "Aviso de Anclora Identity" : "Anclora Identity notice"} message={errorMessage} />}
              </div>
              <nav aria-label={locale === "es" ? "Ayuda de acceso" : "Access help"} className="space-y-1 text-center text-xs text-gray-600 dark:text-gray-300">
                <p>
                  {locale === "es" ? "¿Aún sin cuenta? " : "No account yet? "}
                  <a className="font-semibold underline underline-offset-2" href={`https://anclora-identity.anclora.com/register/anclora-advisor-ai?ui_locales=${locale}`}>{locale === "es" ? "Créala con tu correo" : "Create one with your e-mail"}</a>
                </p>
                <p>
                  <a className="font-semibold underline underline-offset-2" href={`https://anclora-identity.anclora.com/password/recover?client_id=anclora-advisor-ai&ui_locales=${locale}`}>{locale === "es" ? "¿Olvidaste tu contraseña?" : "Forgot your password?"}</a>
                </p>
              </nav>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

