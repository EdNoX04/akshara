"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { COPY, LOCALES, LOCALE_LABEL, LOCALE_SHORT, type Locale } from "@/lib/copy";

type Ctx = { locale: Locale; setLocale: (l: Locale) => void };
const LangCtx = createContext<Ctx>({ locale: "en", setLocale: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [locale, setState] = useState<Locale>("en");

  // The boot script in the layout has already worked out the language (a saved
  // choice first, else the browser's) and written it on <html>.
  useEffect(() => {
    const l = document.documentElement.lang as Locale;
    if (l !== "en" && LOCALES.includes(l)) setState(l);
    document.documentElement.classList.add("lang-ready");
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setState(l);
    document.documentElement.lang = l;
    try {
      localStorage.setItem("ak-lang", l);
    } catch {}
  }, []);

  return <LangCtx.Provider value={{ locale, setLocale }}>{children}</LangCtx.Provider>;
}

export function useLocale() {
  return useContext(LangCtx);
}

/** The words for the current language. */
export function useT() {
  return COPY[useContext(LangCtx).locale];
}

export function LangSwitch() {
  const { locale, setLocale } = useLocale();
  const t = useT();
  return (
    <div className="langs" role="group" aria-label={t.lang}>
      {LOCALES.map((l) => (
        <button key={l} type="button" lang={l} onClick={() => setLocale(l)} aria-pressed={locale === l} aria-label={LOCALE_LABEL[l]} title={LOCALE_LABEL[l]}>
          {LOCALE_SHORT[l]}
        </button>
      ))}
    </div>
  );
}
