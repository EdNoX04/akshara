"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { COPY, LOCALES, LOCALE_LABEL, LOCALE_SHORT, type Locale } from "@/lib/copy";
import { titleOf } from "@/lib/meta";
import { bare, inLang, localeOf } from "@/lib/paths";

type Ctx = { locale: Locale; setLocale: (l: Locale) => void };
const LangCtx = createContext<Ctx>({ locale: "en", setLocale: () => {} });

const saved = () => {
  try {
    return localStorage.getItem("ak-lang");
  } catch {
    return null;
  }
};
/** Changes the address without leaving the page, so the scene keeps its place. */
const readdress = (l: Locale) => history.replaceState(null, "", inLang(l, bare(location.pathname) + location.search + location.hash));

export function LangProvider({ locale: first, children }: { locale: Locale; children: React.ReactNode }) {
  const path = usePathname();
  const [locale, setState] = useState<Locale>(first);

  // The address says which language it is. One without a language follows the
  // reader's own choice, as the boot script in Shell.tsx does for a fresh page.
  useEffect(() => {
    const at = localeOf(location.pathname);
    const mine = saved();
    if (at === "en" && (mine === "hi" || mine === "ta")) return readdress(mine);
    setState(at);
    document.documentElement.lang = at;
    const title = titleOf(at, bare(location.pathname));
    if (title) document.title = title;
  }, [path]);

  const setLocale = useCallback((l: Locale) => {
    try {
      localStorage.setItem("ak-lang", l);
    } catch {}
    setState(l);
    document.documentElement.lang = l;
    readdress(l);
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
  const path = bare(usePathname());
  return (
    <div className="langs" role="group" aria-label={t.lang}>
      {LOCALES.map((l) => (
        <a
          key={l}
          href={inLang(l, path)}
          lang={l}
          hrefLang={l}
          aria-current={locale === l ? "true" : undefined}
          aria-label={LOCALE_LABEL[l]}
          title={LOCALE_LABEL[l]}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
            e.preventDefault();
            setLocale(l);
          }}
        >
          {LOCALE_SHORT[l]}
        </a>
      ))}
    </div>
  );
}
