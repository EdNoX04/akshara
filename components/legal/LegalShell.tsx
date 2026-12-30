"use client";

import L from "@/components/L";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Footer from "@/components/Footer";
import { useLocale } from "@/components/LangProvider";
import { PAGES } from "@/lib/pages";
import { bare } from "@/lib/paths";

export function LegalTabs() {
  const { locale } = useLocale();
  const t = PAGES[locale].legal;
  const path = bare(usePathname());
  const tabs = [["/legal", t.tabs.home], ["/privacy", t.tabs.privacy], ["/terms", t.tabs.terms], ["/licences", t.tabs.licences]];
  // on a phone the row scrolls: bring the open tab into it
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const r = row.current!, on = r.querySelector<HTMLElement>("[aria-current]");
    if (on) r.scrollLeft = on.offsetLeft - (r.clientWidth - on.offsetWidth) / 2;
  }, [path, locale]);
  return (
    <nav className="tabs" ref={row} aria-label={t.title}>
      {tabs.map(([href, name]) => <L key={href} href={href} aria-current={path === href ? "page" : undefined}>{name}</L>)}
    </nav>
  );
}

/** One full legal text, in English, with its short version first in the reader's language. */
export default function LegalShell({ which, updated, children }: { which: "privacy" | "terms" | "licences"; updated: string; children: React.ReactNode }) {
  const { locale } = useLocale();
  const t = PAGES[locale].legal;
  return (
    <>
      <main className="inner legal" id="main">
        <LegalTabs />
        <div className="doc">
          <aside className="brief">
            <h2>{t.tabs.home}</h2>
            <ul>{t[which].map((s) => <li key={s}>{s}</li>)}</ul>
          </aside>
          <article className="full" lang="en">
            {children}
            <p className="updated">Last updated {updated}.</p>
          </article>
        </div>
      </main>
      <Footer />
    </>
  );
}
