"use client";

import { useRouter } from "next/navigation";
import { useAppPreferences, type ThemeMode } from "@/components/providers/AppPreferencesProvider";

const themes: Array<{ value: ThemeMode; label: Record<"es" | "en", string> }> = [
  { value: "dark", label: { es: "oscuro", en: "dark" } },
  { value: "light", label: { es: "claro", en: "light" } },
  { value: "system", label: { es: "sistema", en: "system" } },
];

export function LoginPreferences() {
  const router = useRouter();
  const { locale, setLocale, themeMode, setThemeMode } = useAppPreferences();
  const localeKey = locale === "en" ? "en" : "es";
  const currentThemeIndex = themes.findIndex((theme) => theme.value === themeMode);
  const currentTheme = themes[currentThemeIndex] ?? themes[0]!;
  const nextTheme = themes[(currentThemeIndex + 1) % themes.length] ?? themes[0]!;
  const nextLocale = localeKey === "es" ? "en" : "es";
  const languageLabel = localeKey === "es" ? "Idioma" : "Language";

  return (
    <div className="fixed right-4 top-4 z-50 flex items-center gap-2">
      <div className="advisor-toggle" role="group" aria-label={localeKey === "es" ? "Preferencias de acceso" : "Access preferences"}>
        <button
          type="button"
          onClick={() => setThemeMode(nextTheme.value)}
          className="advisor-toggle-option advisor-toggle-option-icon"
          aria-label={`${localeKey === "es" ? "Tema" : "Theme"}: ${currentTheme.label[localeKey]} → ${nextTheme.label[localeKey]}`}
          title={`${localeKey === "es" ? "Tema" : "Theme"}: ${currentTheme.label[localeKey]} → ${nextTheme.label[localeKey]}`}
        >
          {themeMode === "dark" ? (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>
          ) : themeMode === "light" ? (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setLocale(nextLocale);
            router.refresh();
          }}
          className="advisor-toggle-option advisor-toggle-option-icon"
          aria-label={`${languageLabel}: ${localeKey.toUpperCase()} → ${nextLocale.toUpperCase()}`}
          title={`${languageLabel}: ${localeKey.toUpperCase()} → ${nextLocale.toUpperCase()}`}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
        </button>
      </div>
    </div>
  );
}
